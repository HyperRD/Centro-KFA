import React, { useEffect, useState } from "react";
import axios from "axios";
import Styles from "../css/PostCard.module.css";

const PostCard = ({ post, onEdit, onDelete }) => {
  const featuredImage =
    post._embedded?.['wp:featuredmedia']?.[0]?.source_url ?? null;

  const categories =
    post._embedded?.['wp:term']?.[0]
      ?.filter(t => t.taxonomy === 'category')
      ?.map(t => t.name) ?? [];

  const getExcerpt = (html, maxLength = 150) => {
    const tmp = document.createElement("div");
    tmp.innerHTML = html || "";
    const text = tmp.textContent || tmp.innerText || "";
    return text.length > maxLength ? text.substring(0, maxLength) + "..." : text;
  };

  return (
    <div className={Styles.card}>
      <div className={Styles.imageContainer}>
        {featuredImage ? (
          <img src={featuredImage} alt={post.title.rendered} className={Styles.image} loading="lazy" />
        ) : (
          <div className={Styles.imagePlaceholder}><span>📝</span></div>
        )}
      </div>

      <div className={Styles.content}>
        {categories.length > 0 && (
          <div className={Styles.categories}>
            {categories.map((c,i) => <span key={i} className={Styles.categoryBadge}>{c}</span>)}
          </div>
        )}

        <h3 className={Styles.title} dangerouslySetInnerHTML={{ __html: post.title.rendered }} />
        <p className={Styles.excerpt}>
          {post.excerpt?.rendered ? getExcerpt(post.excerpt.rendered) : getExcerpt(post.content?.rendered)}
        </p>
        <div className={Styles.date}>
          {new Date(post.date).toLocaleDateString("es-ES", { year: "numeric", month: "long", day: "numeric" })}
        </div>

        <div className={Styles.actions}>
          <button onClick={() => onEdit(post.id)} className={Styles.editButton}>Editar</button>
          <button onClick={() => onDelete(post.id)} className={Styles.deleteButton}>Eliminar</button>
        </div>
      </div>
    </div>
  );  
};

const api = axios.create({
  baseURL: "https://centrokfa.com/wp-json/wp/v2",
  headers: { Authorization: `Bearer loax` },
});

const { data } = await api.get(`/media/${post.featured_media}?_fields=source_url`);


export default PostCard;