$(document).ready(function () {

    $("#loginForm").submit(function (e) {
        e.preventDefault();

        const usuario = $("#username").val();
        const password = $("#password").val();

        if (usuario === "" || password === "") {
            alert("Complete todos los campos");
            return;
        }

        if (usuario === "Admin" && password === "1234") {
            alert("Acceso concedido");
            window.location.href = "dashboard.html";
        } else {
            alert("Usuario o contraseña incorrectos");
        }
    });

});
