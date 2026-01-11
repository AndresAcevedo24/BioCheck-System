$(document).ready(function () {

    let cargando = false;

    function mostrarLoader() {
        if (cargando) return;
        cargando = true;

        $(".history-table-container").prepend(`
            <div id="loaderHistorial" style="text-align:center; margin-bottom:1rem;">
                <i class="fa-solid fa-spinner fa-spin"></i> Cargando registros...
            </div>
        `);
    }

    function ocultarLoader() {
        $("#loaderHistorial").fadeOut(300, function () {
            $(this).remove();
            cargando = false;
        });
    }

    $(".btn:contains('Hoy')").click(function (e) {
        e.preventDefault();
        simularCarga("Mostrando registros de hoy");
    });

    $(".btn:contains('Esta Semana')").click(function (e) {
        e.preventDefault();
        simularCarga("Mostrando registros de la semana");
    });

    $(".btn:contains('Este Mes')").click(function (e) {
        e.preventDefault();
        simularCarga("Mostrando registros del mes");
    });

    $(".btn:contains('Filtrar por Usuario')").click(function (e) {
        e.preventDefault();

        const usuario = prompt("Ingrese el nombre del usuario:");
        if (!usuario) return;

        simularCarga(`Filtrando por usuario: ${usuario}`);
    });

    $(".btn:contains('Exportar Datos')").click(function (e) {
        e.preventDefault();

        simularCarga("Exportando datos...");
        setTimeout(() => {
            alert("Datos exportados correctamente (simulación)");
        }, 1500);
    });


    function simularCarga(mensaje) {
        mostrarNotificacion(mensaje);
        mostrarLoader();

        setTimeout(() => {
            ocultarLoader();
        }, 1200);
    }


    function mostrarNotificacion(texto) {
        const alerta = $(`
            <div class="info-note" style="margin-top:1rem;">
                <p><i class="fa-solid fa-circle-info"></i> ${texto}</p>
            </div>
        `);

        $(".history-page .card:first").append(alerta);

        setTimeout(() => alerta.fadeOut(500, () => alerta.remove()), 2500);
    }

});
