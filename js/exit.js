$(document).ready(function () {

    let reconocimientoActivo = false;

    $(".btn-danger:contains('Registrar Salida')").click(function (e) {
        e.preventDefault();

        if (reconocimientoActivo) return;
        reconocimientoActivo = true;

        $(".camera-status p").html(`
            <i class="fa-solid fa-spinner fa-spin"></i>
            Escaneando rostro... por favor manténgase quieto
        `);

        $(".result-waiting").html(`
            <p><i class="fa-solid fa-spinner fa-spin"></i> Analizando datos biométricos...</p>
            <p>Verificando registro de entrada</p>
        `);

        setTimeout(function () {

            const usuario = "Andres Acevedo";
            const horaSalida = new Date().toLocaleTimeString([], {
                hour: '2-digit',
                minute: '2-digit'
            });

            $(".recognition-result").find(".result-waiting").remove();

            $(".recognition-result").prepend(`
                <div class="result-success">
                    <p>
                        <i class="fa-solid fa-circle-check"></i>
                        ¡Salida registrada correctamente!
                    </p>
                    <p>Usuario: ${usuario} – Salida registrada a las ${horaSalida}</p>
                    <p>Jornada laboral completada</p>
                    <a href="dashboard.html" class="btn btn-success">Continuar</a>
                </div>
            `);

            $(".camera-status p").html(`
                <i class="fa-solid fa-circle-check"></i>
                Identificación exitosa
            `);

            reconocimientoActivo = false;

        }, 3000);
    });

    $(".btn-secondary:contains('Reiniciar Cámara')").click(function (e) {
        e.preventDefault();
        reconocimientoActivo = false;
        location.reload();
    });

});
