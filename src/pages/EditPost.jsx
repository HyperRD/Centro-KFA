import React, { useState, useEffect, useRef } from "react";
import axios from "axios";
import SunEditor from "suneditor-react";
import "suneditor/dist/css/suneditor.min.css";
import Styles from "../css/CreatePost.module.css";
import { useParams, useNavigate } from "react-router-dom";

// Configuración global de Axios para enviar el token en todas las solicitudes
const token = localStorage.getItem("authToken");
if (token) {
  axios.defaults.headers.common["Authorization"] = `Bearer ${token}`;
}

const EditPost = () => {
  const { id } = useParams();  // Obtener el ID del post desde la URL
  const navigate = useNavigate();  // Para redirigir después de editar

  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");

  // Imagen destacada
  const [image, setImage] = useState(null);                 // archivo nuevo (si el usuario cambia)
  const [existingImage, setExistingImage] = useState(null); // id de media actual
  const [featuredPreview, setFeaturedPreview] = useState(""); // url para previsualización
  const imageInputRef = useRef(null);

  // Categorías
  const [categories, setCategories] = useState([]);     // ids seleccionados
  const [allCategories, setAllCategories] = useState([]); // todas las categorías
  const [newCategoryName, setNewCategoryName] = useState("");

  const [status, setStatus] = useState("publish");
  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  // === Cargar TODAS las categorías ===
  const fetchAllCategories = async () => {
    try {
      // Traemos muchas por si acaso (puedes paginar si tienes cientos)
      const res = await axios.get(
        "https://centrokfa.com/wp-json/wp/v2/categories?per_page=100&orderby=name&order=asc"
      );
      setAllCategories(res.data);
    } catch (err) {
      console.error("Error al obtener categorías:", err);
    }
  };

  useEffect(() => {
    fetchAllCategories();
  }, []);

  // === Cargar detalles del post ===
  useEffect(() => {
    const fetchPostDetails = async () => {
      try {
        const response = await axios.get(
          `https://centrokfa.com/wp-json/wp/v2/posts/${id}`
        );
        const post = response.data;

        setTitle(post.title.rendered);
        setContent(post.content.rendered);
        setCategories(post.categories || []);
        setStatus(post.status);
        setExistingImage(post.featured_media || null);

      } catch (err) {
        console.error("Error al obtener el post:", err);
        setError("Error al cargar los detalles del post.");
      }
    };
    fetchPostDetails();
  }, [id]);

  // === Cargar URL de la imagen destacada existente ===
  useEffect(() => {
    const fetchFeaturedUrl = async () => {
      if (!existingImage) {
        setFeaturedPreview("");
        return;
      }
      try {
        const res = await axios.get(
          `https://centrokfa.com/wp-json/wp/v2/media/${existingImage}?_fields=source_url,alt_text`
        );
        setFeaturedPreview(res.data?.source_url || "");
      } catch (err) {
        console.error("No se pudo cargar la imagen destacada:", err);
        setFeaturedPreview("");
      }
    };
    fetchFeaturedUrl();
  }, [existingImage]);

  // === Handlers de imagen ===
  const handleImageChange = (e) => {
    const file = e.target.files[0];
    setImage(file || null);
    // Previsualiza la nueva imagen si se selecciona
    if (file) {
      const previewUrl = URL.createObjectURL(file);
      setFeaturedPreview(previewUrl);
    } else {
      // Si vacías, vuelve a la existente (si hay)
      setImage(null);
    }
  };

  const triggerChangeImage = () => {
    if (imageInputRef.current) imageInputRef.current.click();
  };

  // === Handlers de categorías ===
  const toggleCategory = (catId) => {
    setCategories((prev) =>
      prev.includes(catId) ? prev.filter((id) => id !== catId) : [...prev, catId]
    );
  };

  const handleAddCategory = async () => {
    const name = newCategoryName.trim();
    if (!name) return;

    try {
      const res = await axios.post("https://centrokfa.com/wp-json/wp/v2/categories", {
        name,
      });
      const newCat = res.data;
      // Añadir al listado y seleccionarla
      setAllCategories((prev) => [newCat, ...prev].sort((a, b) => a.name.localeCompare(b.name)));
      setCategories((prev) => [...prev, newCat.id]);
      setNewCategoryName("");
    } catch (err) {
      console.error("Error al crear categoría:", err);
      setError("No se pudo crear la categoría (verifica permisos y que no exista).");
      setTimeout(() => setError(""), 3000);
    }
  };

  const handleDeleteCategory = async (catId) => {
    const cat = allCategories.find((c) => c.id === catId);
    if (!window.confirm(`¿Eliminar la categoría "${cat?.name || catId}"? Esta acción no se puede deshacer.`)) {
      return;
    }
    try {
      await axios.delete(`https://centrokfa.com/wp-json/wp/v2/categories/${catId}?force=true`);
      // quitar del listado
      setAllCategories((prev) => prev.filter((c) => c.id !== catId));
      // deseleccionar si estaba seleccionada
      setCategories((prev) => prev.filter((id) => id !== catId));
    } catch (err) {
      console.error("Error al borrar categoría:", err);
      setError("No se pudo borrar la categoría (puede ser la predeterminada o no tienes permisos).");
      setTimeout(() => setError(""), 3000);
    }
  };

  // === Submit ===
  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    // Limpiar contenido mínimo
    const cleanedContent = content.trim().replace(/<p><br><\/p>/g, "").trim();

    if (!title.trim()) {
      setError("El título es obligatorio");
      return;
    }
    if (!cleanedContent) {
      setError("El contenido no puede estar vacío");
      return;
    }
    if (!categories.length) {
      setError("Debe seleccionar al menos una categoría");
      return;
    }

    // Si el usuario seleccionó una nueva imagen, súbela y reemplaza featured_media
    let featuredImageId = existingImage;
    if (image) {
      const formData = new FormData();
      formData.append("file", image);
      try {
        const mediaResponse = await axios.post(
          "https://centrokfa.com/wp-json/wp/v2/media",
          formData,
          { headers: { "Content-Type": "multipart/form-data" } }
        );
        featuredImageId = mediaResponse.data.id;
      } catch (err) {
        console.error("Error al subir la imagen:", err);
        setError("Error al subir la imagen");
        return;
      }
    }

    const postData = {
      title,
      content: cleanedContent,
      status,
      categories,
      featured_media: featuredImageId,
    };

    try {
      const response = await axios.put(
        `https://centrokfa.com/wp-json/wp/v2/posts/${id}`,
        postData
      );

      console.log("✅ Post editado:", response.data);
      setSuccessMessage("✅ Post editado exitosamente 🎉");

      // limpiar inputs de imagen nueva (mantiene la actual si no cambiaste)
      if (imageInputRef.current) imageInputRef.current.value = "";
      setImage(null);

      setTimeout(() => {
        setSuccessMessage("");
        navigate("/");  // Redirige al dashboard después de editar
      }, 1500);
    } catch (err) {
      console.error("❌ Error al editar el post:", err);
      setError("Hubo un error al editar el post");
    }
  };

  return (
    <section className={Styles.createPost}>
      <form onSubmit={handleSubmit}>
        {/* Título */}
        <div className={Styles.formGroup}>
          <label className={Styles.title}>Título del post</label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
            className={Styles.input}
          />
        </div>

        {/* Contenido */}
        <div className={Styles.formGroup}>
          <label className={Styles.title}>Contenido</label>
          <SunEditor
            setContents={content}
            onChange={setContent}
            setOptions={{
              height: 300,
              buttonList: [
                ["undo", "redo"],
                ["bold", "italic", "underline", "strike"],
                ["formatBlock"],
                ["align", "list", "blockquote"],
                ["table", "link", "image", "video"],
                ["removeFormat"],
              ],
            }}
          />
        </div>

        {/* Imagen destacada (preview + cambiar) */}
        <div className={Styles.formGroup}>
          <label className={Styles.title}>Imagen destacada</label>

          {/* Vista previa si existe */}
          {featuredPreview ? (
            <div style={{ marginBottom: "10px" }}>
              <img
                src={featuredPreview}
                alt="Imagen destacada"
                style={{ maxWidth: "100%", borderRadius: 12 }}
                loading="lazy"
              />
            </div>
          ) : (
            <div style={{ marginBottom: "10px", color: "#94a3b8" }}>
              (Este post no tiene imagen destacada)
            </div>
          )}

          {/* Botón para cambiar imagen */}
          <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
            <button
              type="button"
              onClick={triggerChangeImage}
              style={{
                padding: "8px 14px",
                borderRadius: 10,
                background: "#334155",
                color: "#fff",
                border: "none",
                cursor: "pointer",
              }}
            >
              Cambiar imagen
            </button>

            <input
              type="file"
              ref={imageInputRef}
              onChange={handleImageChange}
              accept="image/*"
              style={{ display: "none" }}
            />
          </div>
        </div>

        {/* Categorías: checklist + crear/borrar */}
        <div className={Styles.formGroup}>
          <label className={Styles.title}>Categorías</label>

          {/* Seleccionadas (chips) */}
          {categories.length > 0 && (
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 8 }}>
              {categories.map((idCat) => {
                const obj = allCategories.find((c) => c.id === idCat);
                return (
                  <span
                    key={idCat}
                    style={{
                      background: "#334155",
                      color: "#e5e7eb",
                      borderRadius: 999,
                      padding: "4px 10px",
                      fontSize: 12,
                    }}
                  >
                    {obj?.name || idCat}
                  </span>
                );
              })}
            </div>
          )}

          {/* Lista de todas con checkbox + borrar */}
          <div
            style={{
              border: "1px solid #334155",
              borderRadius: 10,
              padding: 10,
              maxHeight: 260,
              overflow: "auto",
              background: "#0f172a14",
            }}
          >
            {allCategories.length === 0 ? (
              <div style={{ color: "#94a3b8" }}>No hay categorías.</div>
            ) : (
              allCategories.map((cat) => (
                <div
                  key={cat.id}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: 10,
                    padding: "6px 0",
                    borderBottom: "1px dashed #33415555",
                  }}
                >
                  <label style={{ display: "flex", alignItems: "center", gap: 8, cursor: "pointer" }}>
                    <input
                      type="checkbox"
                      checked={categories.includes(cat.id)}
                      onChange={() => toggleCategory(cat.id)}
                    />
                    <span>{cat.name}</span>
                  </label>

                  <button
                    type="button"
                    onClick={() => handleDeleteCategory(cat.id)}
                    title="Borrar categoría"
                    style={{
                      background: "#dc1c2c",
                      color: "#fff",
                      border: "none",
                      padding: "4px 8px",
                      borderRadius: 8,
                      cursor: "pointer",
                      fontSize: 12,
                    }}
                  >
                    Borrar
                  </button>
                </div>
              ))
            )}
          </div>

          {/* Crear nueva categoría */}
          <div style={{ display: "flex", gap: 8, marginTop: 10 }}>
            <input
              type="text"
              value={newCategoryName}
              onChange={(e) => setNewCategoryName(e.target.value)}
              placeholder="Nueva categoría"
              style={{
                flex: 1,
                padding: "8px 10px",
                borderRadius: 8,
                border: "1px solid #334155",
                background: "#0b1220",
                color: "#e5e7eb",
              }}
            />
            <button
              type="button"
              onClick={handleAddCategory}
              style={{
                padding: "8px 14px",
                borderRadius: 8,
                background: "#22c55e",
                color: "#fff",
                border: "none",
                cursor: "pointer",
                whiteSpace: "nowrap",
              }}
            >
              Añadir
            </button>
          </div>
        </div>

        {/* Estado */}
        <div className={Styles.formGroup}>
          <label className={Styles.title}>Estado del post</label>
          <select value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="publish">Publicado</option>
            <option value="draft">Borrador</option>
          </select>
        </div>

        {/* Mensajes */}
        {error && <div className={Styles.error}>{error}</div>}
        {successMessage && <div className={Styles.success}>{successMessage}</div>}

        {/* Enviar */}
        <button type="submit" className={Styles.button}>
          Editar Post
        </button>
      </form>
    </section>
  );
};

export default EditPost;
