import React, { useState, useEffect, useRef } from "react";
import axios from "axios";
import SunEditor from "suneditor-react";
import "suneditor/dist/css/suneditor.min.css";
import Styles from "../css/CreatePost.module.css";

const CreatePost = () => {
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [image, setImage] = useState(null);
  const [featuredPreview, setFeaturedPreview] = useState("");
  const imageInputRef = useRef(null);

  const [categories, setCategories] = useState([]);
  const [allCategories, setAllCategories] = useState([]);
  const [newCategoryName, setNewCategoryName] = useState("");

  const [status, setStatus] = useState("publish");
  const [error, setError] = useState("");
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const token = localStorage.getItem("authToken");

  // Obtener todas las categorías
  const fetchAllCategories = async () => {
    try {
      const response = await axios.get(
        "https://centrokfa.com/wp-json/wp/v2/categories?per_page=100&orderby=name&order=asc"
      );
      setAllCategories(response.data);
    } catch (err) {
      console.error("Error al obtener categorías:", err);
    }
  };

  useEffect(() => {
    fetchAllCategories();
  }, []);

  // Manejo de imagen
  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setImage(file);
      setFeaturedPreview(URL.createObjectURL(file));
    }
  };

  const clearSelectedImage = () => {
    setImage(null);
    setFeaturedPreview("");
    if (imageInputRef.current) imageInputRef.current.value = "";
  };

  // Manejo de categorías
  const toggleCategory = (catId) => {
    setCategories((prev) =>
      prev.includes(catId) ? prev.filter((id) => id !== catId) : [...prev, catId]
    );
  };

  const handleAddCategory = async () => {
    const name = newCategoryName.trim();
    if (!name) return;
    try {
      const res = await axios.post(
        "https://centrokfa.com/wp-json/wp/v2/categories",
        { name },
        token ? { headers: { Authorization: `Bearer ${token}` } } : {}
      );
      setAllCategories((prev) => [res.data, ...prev]);
      setCategories((prev) => [...prev, res.data.id]);
      setNewCategoryName("");
    } catch (err) {
      console.error("Error al crear categoría:", err);
      setError("No se pudo crear la categoría (verifica permisos o nombre duplicado)");
    }
  };

  const handleDeleteCategory = async (catId) => {
    if (!window.confirm("¿Seguro que deseas eliminar esta categoría?")) return;
    try {
      await axios.delete(
        `https://centrokfa.com/wp-json/wp/v2/categories/${catId}?force=true`,
        token ? { headers: { Authorization: `Bearer ${token}` } } : {}
      );
      setAllCategories((prev) => prev.filter((c) => c.id !== catId));
      setCategories((prev) => prev.filter((id) => id !== catId));
    } catch (err) {
      console.error("Error al borrar categoría:", err);
      setError("No se pudo borrar la categoría");
    }
  };

  // Crear post
  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    const cleanedContent = content.trim().replace(/<p><br><\/p>/g, "").trim();

    if (!title.trim()) return setError("El título es obligatorio");
    if (!cleanedContent) return setError("El contenido no puede estar vacío");
    if (categories.length === 0)
      return setError("Debe seleccionar al menos una categoría");

    let featuredImageId = null;
    if (image) {
      const formData = new FormData();
      formData.append("file", image);
      try {
        const mediaResponse = await axios.post(
          "https://centrokfa.com/wp-json/wp/v2/media",
          formData,
          {
            headers: {
              "Content-Type": "multipart/form-data",
              ...(token ? { Authorization: `Bearer ${token}` } : {}),
            },
          }
        );
        featuredImageId = mediaResponse.data.id;
      } catch (err) {
        console.error("Error al subir la imagen:", err);
        return setError("Error al subir la imagen");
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
      await axios.post(
        "https://centrokfa.com/wp-json/wp/v2/posts",
        postData,
        token ? { headers: { Authorization: `Bearer ${token}` } } : {}
      );

      // Mostrar modal de éxito
      setShowSuccessModal(true);

      // Resetear formulario
      setTitle("");
      setContent("");
      setImage(null);
      setFeaturedPreview("");
      setCategories([]);
      if (imageInputRef.current) imageInputRef.current.value = "";

      // Refrescar categorías y cerrar modal
      setTimeout(() => {
        setShowSuccessModal(false);
        fetchAllCategories();
      }, 2000);
    } catch (err) {
      console.error("❌ Error al crear el post:", err);
      setError("Hubo un error al crear el post");
    }
  };

  return (
    <>
      {/* Modal de éxito */}
      {showSuccessModal && (
        <div className={Styles.modalOverlay}>
          <div className={Styles.modalBox}>
            <h2>✅ Post creado correctamente</h2>
            <p>El contenido fue publicado exitosamente.</p>
          </div>
        </div>
      )}

      <section className={Styles.createPost}>
        <form onSubmit={handleSubmit}>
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
                defaultStyle: "text-align: left;",
              }}
            />
          </div>

          {/* Imagen destacada */}
          <div className={Styles.formGroup}>
            <label className={Styles.title}>Imagen destacada</label>

            {featuredPreview ? (
              <div style={{ marginBottom: 10 }}>
                <img
                  src={featuredPreview}
                  alt="Preview"
                  style={{ maxWidth: "100%", borderRadius: 12 }}
                  loading="lazy"
                />
              </div>
            ) : (
              <div style={{ marginBottom: 10, color: "#94a3b8" }}>
                (Sin imagen seleccionada)
              </div>
            )}

            <div style={{ display: "flex", gap: 10 }}>
              <button
                type="button"
                onClick={() => imageInputRef.current.click()}
                style={{
                  padding: "8px 14px",
                  borderRadius: 10,
                  background: "#334155",
                  color: "#fff",
                  border: "none",
                  cursor: "pointer",
                }}
              >
                {featuredPreview ? "Cambiar imagen" : "Seleccionar imagen"}
              </button>
              {featuredPreview && (
                <button
                  type="button"
                  onClick={clearSelectedImage}
                  style={{
                    padding: "8px 14px",
                    borderRadius: 10,
                    background: "#dc1c2c",
                    color: "#fff",
                    border: "none",
                    cursor: "pointer",
                  }}
                >
                  Quitar
                </button>
              )}
              <input
                type="file"
                ref={imageInputRef}
                onChange={handleImageChange}
                accept="image/*"
                style={{ display: "none" }}
              />
            </div>
          </div>

          {/* Categorías */}
          <div className={Styles.formGroup}>
            <label className={Styles.title}>Categorías</label>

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
                    <label style={{ display: "flex", gap: 8, cursor: "pointer" }}>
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

          {error && <div className={Styles.error}>{error}</div>}

          <button type="submit" className={Styles.button}>
            Crear Post
          </button>
        </form>
      </section>
    </>
  );
};

export default CreatePost;
