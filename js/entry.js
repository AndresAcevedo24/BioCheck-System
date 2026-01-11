$(document).ready(function () {

    let reconocimientoActivo = false;

    $(".btn-success:contains('Iniciar Reconocimiento')").click(function (e) {
        e.preventDefault();

        if (reconocimientoActivo) return;
        reconocimientoActivo = true;

        $(".camera-status p").html(`
            <i class="fa-solid fa-spinner fa-spin"></i>
            Escaneando rostro... por favor manténgase quieto
        `);

        $(".result-waiting").html(`
            <p><i class="fa-solid fa-spinner fa-spin"></i> Analizando datos biométricos...</p>
            <p>Comparando con base de datos</p>
        `);

        setTimeout(function () {

            const usuario = "Andres Acevedo";
            const hora = new Date().toLocaleTimeString([], {
                hour: '2-digit',
                minute: '2-digit'
            });

            $(".recognition-result").find(".result-waiting").remove();

            $(".recognition-result").prepend(`
                <div class="result-success">
                    <p>
                        <i class="fa-solid fa-circle-check"></i>
                        ¡Personal Identificado correctamente!
                    </p>
                    <p>Usuario: ${usuario} – Entrada registrada a las ${hora}</p>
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

    $("a:contains('Código de Acceso'), a:contains('Código QR'), a:contains('Tarjeta')").click(function (e) {
        e.preventDefault();
        alert("Método alternativo en desarrollo");
    });

});
