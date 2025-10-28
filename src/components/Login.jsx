import React, { useState } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import Style from "../css/Login.module.css";
import Logo from "../assets/Logo.png";

function Login() {
  const ApiUrl = "https://centrokfa.com/?rest_route=/simple-jwt-login/v1/auth";
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    email: "",
    password: "",
    AUTH_KEY: "centrokfakey",
  });
  const [errorMsg, setErrorMsg] = useState("");
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    setErrorMsg("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg("");
    setLoading(true);

    try {
      const res = await axios.post(ApiUrl, formData);
      const token = res.data?.data?.jwt;
      if (!token) throw new Error("Token no recibido");
      localStorage.setItem("authToken", token);
      navigate("/");
    } catch (err) {
      setErrorMsg("Correo o contraseña incorrectos.");
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={Style.loginContainer}>
      <div className={Style.card}>
        <img src={Logo} alt="Logo" className={Style.logo} />
        <h2 className={Style.title}>¡Bienvenido de nuevo!</h2>
        <p className={Style.subtitle}>Accede con tus credenciales para continuar.</p>

        <form onSubmit={handleSubmit} className={Style.form}>
          <input
            type="email"
            name="email"
            placeholder="Correo electrónico"
            value={formData.email}
            onChange={handleChange}
            required
            className={Style.input}
          />
          <input
            type="password"
            name="password"
            placeholder="Contraseña"
            value={formData.password}
            onChange={handleChange}
            required
            className={Style.input}
          />

          {errorMsg && <p className={Style.error}>{errorMsg}</p>}

          <button
            type="submit"
            className={`${Style.button} ${loading ? Style.loading : ""}`}
            disabled={loading}
          >
            {loading ? "Entrando..." : "Iniciar sesión"}
          </button>
        </form>

        <div className={Style.footer}>
          <a href="#" className={Style.link}>
            ¿Olvidaste tu contraseña?
          </a>
        </div>
      </div>
    </div>
  );
}

export default Login;
