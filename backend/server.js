const express = require("express");
const cors = require("cors");
const { poolPromise, sql } = require("./db");

const app = express();
const PORT = 3000;

app.use(cors());
app.use(express.json());

function formatTime(value) {
    if (!value) return '--:--';
    if (typeof value === 'string') return value.substring(0, 5);
    if (value instanceof Date) return value.toTimeString().substring(0, 5);
    const str = value.toString();
    return str.length >= 5 ? str.substring(0, 5) : '--:--';
}

app.post("/login", async (req, res) => {
    const { usuario, password } = req.body;

    try {
        const pool = await poolPromise;

        const result = await pool.request()
            .input("usuario", sql.NVarChar, usuario)
            .input("password", sql.NVarChar, password)
            .query(`
                SELECT * FROM Usuarios
                WHERE Correo_Usuario = @usuario
                AND Contraseña = @password
                AND Estado = 1
            `);

        if (result.recordset.length > 0) {
            res.json({
                success: true,
                rol: result.recordset[0].Rol
            });
        } else {
            res.json({
                success: false,
                message: "Credenciales incorrectas"
            });
        }

    } catch (error) {
        console.error(error);
        res.status(500).json({
            success: false,
            message: "Error del servidor"
        });
    }
});

app.get("/dashboard/stats", async (req, res) => {
    try {
        const pool = await poolPromise;

        const personal = await pool.request().query(`
            SELECT COUNT(*) AS total FROM Personal WHERE Estado_Activo = 1
        `);

        const entradasHoy = await pool.request().query(`
            SELECT COUNT(*) AS total 
            FROM Accesos 
            WHERE Tipo_Acceso = 'ENTRADA'
            AND CAST(Timestamp_Acceso AS DATE) = CAST(GETDATE() AS DATE)
        `);

        const salidasHoy = await pool.request().query(`
            SELECT COUNT(*) AS total 
            FROM Accesos 
            WHERE Tipo_Acceso = 'SALIDA'
            AND CAST(Timestamp_Acceso AS DATE) = CAST(GETDATE() AS DATE)
        `);

        const dentroInstalaciones = await pool.request().query(`
            SELECT COUNT(*) AS total 
            FROM Personal
            WHERE Dentro_Instalaciones = 1 AND Estado_Activo = 1
        `);

        res.json({
            personalRegistrado: personal.recordset[0].total,
            entradasHoy: entradasHoy.recordset[0].total,
            salidasHoy: salidasHoy.recordset[0].total,
            dentroInstalaciones: dentroInstalaciones.recordset[0].total,
            ultimaActualizacion: new Date().toLocaleTimeString()
        });

    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Error al obtener estadísticas" });
    }
});

app.post("/entry", async (req, res) => {
    const { personaId } = req.body;

    if (!personaId) {
        return res.status(400).json({
            success: false,
            message: "personaId requerido"
        });
    }

    try {
        const pool = await poolPromise;

        const personaCheck = await pool.request()
            .input("personaId", sql.Int, personaId)
            .query(`
                SELECT Id_Personal, Nombre, Dentro_Instalaciones 
                FROM Personal 
                WHERE Id_Personal = @personaId AND Estado_Activo = 1
            `);

        if (personaCheck.recordset.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Personal no encontrado o inactivo"
            });
        }

        const persona = personaCheck.recordset[0];

        if (persona.Dentro_Instalaciones) {
            return res.status(400).json({
                success: false,
                message: "El personal ya está dentro de las instalaciones"
            });
        }

        await pool.request()
            .input("personaId", sql.Int, personaId)
            .query(`
                INSERT INTO Accesos (Id_Personal, Tipo_Acceso, Timestamp_Acceso)
                VALUES (@personaId, 'ENTRADA', GETDATE())
            `);

        await pool.request()
            .input("personaId", sql.Int, personaId)
            .query(`
                UPDATE Personal
                SET Dentro_Instalaciones = 1
                WHERE Id_Personal = @personaId
            `);

        res.json({
            success: true,
            message: "Entrada registrada correctamente",
            usuario: persona.Nombre,
            hora: new Date().toLocaleTimeString("es-MX", {
                hour: "2-digit",
                minute: "2-digit"
            })
        });

    } catch (error) {
        console.error("ERROR ENTRY:", error);
        res.status(500).json({
            success: false,
            message: "Error al registrar la entrada"
        });
    }
});

app.post("/exit", async (req, res) => {
    const { personaId } = req.body;

    if (!personaId) {
        return res.status(400).json({ 
            success: false,
            message: "personaId requerido" 
        });
    }

    try {
        const pool = await poolPromise;

        const personaResult = await pool.request()
            .input("personaId", sql.Int, personaId)
            .query(`
                SELECT Id_Personal, Nombre, Dentro_Instalaciones 
                FROM Personal 
                WHERE Id_Personal = @personaId AND Estado_Activo = 1
            `);

        if (personaResult.recordset.length === 0) {
            return res.status(404).json({ 
                success: false,
                message: "Personal no encontrado o inactivo" 
            });
        }

        const persona = personaResult.recordset[0];

        if (!persona.Dentro_Instalaciones) {
            return res.status(400).json({
                success: false,
                message: "No se puede registrar salida sin una entrada previa"
            });
        }

        await pool.request()
            .input("personaId", sql.Int, personaId)
            .query(`
                INSERT INTO Accesos (Id_Personal, Tipo_Acceso, Timestamp_Acceso)
                VALUES (@personaId, 'SALIDA', GETDATE())
            `);

        await pool.request()
            .input("personaId", sql.Int, personaId)
            .query(`
                UPDATE Personal 
                SET Dentro_Instalaciones = 0 
                WHERE Id_Personal = @personaId
            `);

        res.json({
            success: true,
            message: "Salida registrada correctamente",
            usuario: persona.Nombre,
            hora: new Date().toLocaleTimeString("es-MX", {
                hour: "2-digit",
                minute: "2-digit"
            })
        });

    } catch (error) {
        console.error("ERROR EXIT:", error);
        res.status(500).json({ 
            success: false,
            message: "Error interno del servidor" 
        });
    }
});

app.get("/history", async (req, res) => {
    try {
        const pool = await poolPromise;
        const { fecha, nombre, tipo, semana, mes } = req.query;

        let query = `
            SELECT 
                a.Id_Acceso,
                p.Id_Personal as personaId,
                p.Nombre,
                p.Nombre_Documento as documento,
                a.Tipo_Acceso,
                a.Timestamp_Acceso,
                FORMAT(a.Timestamp_Acceso, 'hh:mm tt') as horaFormateada,
                FORMAT(a.Timestamp_Acceso, 'dd/MM/yyyy') as fechaFormateada
            FROM Accesos a
            INNER JOIN Personal p ON a.Id_Personal = p.Id_Personal
            WHERE p.Estado_Activo = 1
        `;

        const request = pool.request();

        if (fecha) {
            query += " AND CAST(a.Timestamp_Acceso AS DATE) = CAST(@fecha AS DATE)";
            request.input("fecha", sql.Date, fecha);
        }

        else if (semana === "true") {
            query += `
                AND a.Timestamp_Acceso >= DATEADD(day, 1-DATEPART(weekday, GETDATE()), CAST(GETDATE() AS DATE))
				AND a.Timestamp_Acceso < DATEADD(day, 1, CAST(GETDATE() AS DATE))
            `;
        }

        else if (mes === "true") {
            query += `
                AND YEAR(a.Timestamp_Acceso) = YEAR(GETDATE())
                AND MONTH(a.Timestamp_Acceso) = MONTH(GETDATE())
            `;
        }

        if (nombre) {
            query += " AND p.Nombre LIKE @nombre";
            request.input("nombre", sql.NVarChar, `%${nombre}%`);
        }

        if (tipo) {
            query += " AND a.Tipo_Acceso = @tipo";
            request.input("tipo", sql.NVarChar, tipo);
        }

        query += " ORDER BY a.Timestamp_Acceso DESC";

        const result = await request.query(query);
        const registrosAgrupados = {};
        const registrosProcesados = [];

        result.recordset.forEach(registro => {
            const key = registro.personaId;

            if (!registrosAgrupados[key]) {
                registrosAgrupados[key] = {
                    personaId: key,
                    nombre: registro.Nombre,
                    documento: registro.documento,
                    entradas: [],
                    salidas: []
                };
            }

            if (registro.Tipo_Acceso === 'ENTRADA') {
                registrosAgrupados[key].entradas.push({
                    id: registro.Id_Acceso,
                    timestamp: registro.Timestamp_Acceso,
                    hora: registro.horaFormateada,
                    fecha: registro.fechaFormateada
                });
            } else if (registro.Tipo_Acceso === 'SALIDA') {
                registrosAgrupados[key].salidas.push({
                    id: registro.Id_Acceso,
                    timestamp: registro.Timestamp_Acceso,
                    hora: registro.horaFormateada,
                    fecha: registro.fechaFormateada
                });
            }
        });

        Object.values(registrosAgrupados).forEach(persona => {
            persona.entradas.sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));
            persona.salidas.sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));

            for (let i = 0; i < Math.max(persona.entradas.length, persona.salidas.length); i++) {
                const entrada = persona.entradas[i];
                const salida = persona.salidas[i];

                if (entrada) {
                    let duracion = '--';
                    let estado = 'EN INSTALACIONES';
                    let horaSalida = '--:--';

                    if (salida && new Date(salida.timestamp) > new Date(entrada.timestamp)) {
                        const duracionMs = new Date(salida.timestamp) - new Date(entrada.timestamp);
                        const horas = Math.floor(duracionMs / (1000 * 60 * 60));
                        const minutos = Math.floor((duracionMs % (1000 * 60 * 60)) / (1000 * 60));
                        duracion = `${horas}h ${minutos}m`;
                        estado = 'SALIDA';
                        horaSalida = salida.hora;
                    }

                    registrosProcesados.push({
                        id: entrada.id ? `#${entrada.id.toString().padStart(3, '0')}` : 'N/A',
                        nombre: persona.nombre || 'N/A',
                        horaEntrada: entrada.hora || '--:--',
                        horaSalida: horaSalida,
                        duracion: duracion,
                        metodo: 'Facial',
                        estado: estado,
                        documento: persona.documento || 'N/A'
                    });
                }
            }
        });

        registrosProcesados.sort((a, b) => {
            if (a.estado === 'EN INSTALACIONES' && b.estado !== 'EN INSTALACIONES') return -1;
            if (a.estado !== 'EN INSTALACIONES' && b.estado === 'EN INSTALACIONES') return 1;
            return 0;
        });

        res.json({
            success: true,
            registros: registrosProcesados,
            total: registrosProcesados.length,
            dentroInstalaciones: registrosProcesados.filter(r => r.estado === 'EN INSTALACIONES').length,
            fechaActual: new Date().toLocaleDateString('es-MX')
        });

    } catch (error) {
        console.error("ERROR HISTORY:", error);
        res.status(500).json({
            success: false,
            message: "Error al obtener el historial"
        });
    }
});



app.get("/history/stats", async (req, res) => {
    try {
        const pool = await poolPromise;
        
        const methods = [
            { metodo: 'Facial', porcentaje: 100 }
        ];
        
        const horarios = await pool.request().query(`
            SELECT 
                MIN(CONVERT(TIME, Timestamp_Acceso)) as entradaTemprana,
                MAX(CONVERT(TIME, Timestamp_Acceso)) as entradaTardia,
                AVG(DATEDIFF(MINUTE, '00:00', CONVERT(TIME, Timestamp_Acceso))) as promedioMinutos
            FROM Accesos 
            WHERE Tipo_Acceso = 'ENTRADA'
            AND CAST(Timestamp_Acceso AS DATE) = CAST(GETDATE() AS DATE)
        `);
        
        const duracion = await pool.request().query(`
            SELECT AVG(DATEDIFF(MINUTE, e.Timestamp_Acceso, s.Timestamp_Acceso)) as promedioMinutos
            FROM Accesos e
            INNER JOIN Accesos s ON e.Id_Personal = s.Id_Personal 
                AND CAST(e.Timestamp_Acceso AS DATE) = CAST(s.Timestamp_Acceso AS DATE)
                AND e.Tipo_Acceso = 'ENTRADA' 
                AND s.Tipo_Acceso = 'SALIDA'
                AND e.Timestamp_Acceso < s.Timestamp_Acceso
            WHERE CAST(e.Timestamp_Acceso AS DATE) = CAST(GETDATE() AS DATE)
        `);
        
        const horariosData = horarios.recordset[0] || {};
        const duracionData = duracion.recordset[0] || {};
        
        res.json({
            success: true,
            metodos: methods,
            horarios: {
                entradaTemprana: formatTime(horariosData.entradaTemprana),
                entradaTardia: formatTime(horariosData.entradaTardia),
                promedio: horariosData.promedioMinutos ? 
                    `${Math.floor(horariosData.promedioMinutos/60)}:${Math.floor(horariosData.promedioMinutos%60).toString().padStart(2, '0')}` : '--:--'
            },
            duracion: {
                promedio: duracionData.promedioMinutos ? 
                    `${Math.floor(duracionData.promedioMinutos/60)}h ${Math.floor(duracionData.promedioMinutos%60)}m` : '--'
            }
        });
        
    } catch (error) {
        console.error("ERROR HISTORY STATS:", error);
        res.status(500).json({ 
            success: false,
            message: "Error al obtener estadísticas" 
        });
    }
});

app.get("/history/range", async (req, res) => {
    try {
        const { inicio, fin } = req.query;
        const pool = await poolPromise;
        
        if (!inicio || !fin) {
            return res.status(400).json({
                success: false,
                message: "Fechas de inicio y fin requeridas"
            });
        }
        
        const result = await pool.request()
            .input("inicio", sql.Date, inicio)
            .input("fin", sql.Date, fin)
            .query(`
                SELECT 
                    a.Id_Acceso,
                    p.Nombre,
                    p.Nombre_Documento as documento,
                    a.Tipo_Acceso,
                    a.Timestamp_Acceso,
                    FORMAT(a.Timestamp_Acceso, 'hh:mm tt') as horaFormateada,
                    FORMAT(a.Timestamp_Acceso, 'dd/MM/yyyy') as fechaFormateada,
                    CASE 
                        WHEN a.Tipo_Acceso = 'ENTRADA' THEN 'ENTRADA'
                        ELSE 'SALIDA'
                    END as estado
                FROM Accesos a
                INNER JOIN Personal p ON a.Id_Personal = p.Id_Personal
                WHERE p.Estado_Activo = 1
                AND CAST(a.Timestamp_Acceso AS DATE) BETWEEN @inicio AND @fin
            `);
        
        res.json({
            success: true,
            registros: result.recordset,
            total: result.recordset.length,
            periodo: `${inicio} al ${fin}`
        });
        
    } catch (error) {
        console.error("ERROR HISTORY RANGE:", error);
        res.status(500).json({ 
            success: false,
            message: "Error al obtener el historial por rango" 
        });
    }
});

app.get("/personal", async (req, res) => {
    try {
        const pool = await poolPromise;
        const result = await pool.request().query(`
            SELECT Id_Personal, Nombre, Nombre_Documento as documento, Dentro_Instalaciones
            FROM Personal
            WHERE Estado_Activo = 1
            ORDER BY Nombre
        `);
        
        res.json({
            success: true,
            personal: result.recordset
        });
        
    } catch (error) {
        console.error("ERROR PERSONAL:", error);
        res.status(500).json({ 
            success: false,
            message: "Error al obtener el personal" 
        });
    }
});

app.listen(PORT, () => {
    console.log(`Servidor corriendo en http://localhost:${PORT}`);
});
