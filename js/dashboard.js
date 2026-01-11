$(document).ready(function () {

    console.log("Dashboard cargado correctamente");

    function cargarEstadisticas() {

        setTimeout(function () {

            const data = {
                personasRegistradas: 184,
                entradasHoy: 56,
                salidasHoy: 49,
                dentroPlanta: 79,
                ultimaActualizacion: "Hoy " + new Date().toLocaleTimeString()
            };

            $(".stat-value").eq(0).text(data.personasRegistradas);
            $(".stat-value").eq(1).text(data.entradasHoy);
            $(".stat-value").eq(2).text(data.salidasHoy);
            $(".stat-value").eq(3).text(data.dentroPlanta);

            $("p:contains('Última actualización')")
                .html(`<strong><i class="fa-solid fa-rotate"></i> Última actualización:</strong> ${data.ultimaActualizacion}`);

        }, 1000); 
    }

    cargarEstadisticas();

    $("a:contains('Cerrar Sesión')").click(function (e) {
        e.preventDefault();

        if (confirm("¿Desea cerrar sesión?")) {
            window.location.href = "index.html";
        }
    });

    $(".quick-actions a[href='#']").click(function (e) {
        e.preventDefault();
        alert("Funcionalidad en desarrollo");
    });

});
