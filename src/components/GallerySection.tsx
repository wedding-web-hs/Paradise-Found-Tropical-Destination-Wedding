import React, { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Expand, X } from 'lucide-react';
import { GALLERY_PHOTOS, GalleryPhoto } from '../data/weddingData';

type CategoryFilter = 'All' | GalleryPhoto['category'];

export const GallerySection: React.FC = () => {
  const [filter, setFilter] = useState<CategoryFilter>('All');
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  const visiblePhotos =
    filter === 'All'
      ? GALLERY_PHOTOS
      : GALLERY_PHOTOS.filter((p) => p.category === filter);

  const activePhoto = activeIndex !== null ? visiblePhotos[activeIndex] ?? null : null;

  useEffect(() => {
    if (activeIndex === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setActiveIndex(null);
      if (e.key === 'ArrowRight') {
        setActiveIndex((prev) => (prev === null ? null : (prev + 1) % visiblePhotos.length));
      }
      if (e.key === 'ArrowLeft') {
        setActiveIndex((prev) =>
          prev === null ? null : (prev - 1 + visiblePhotos.length) % visiblePhotos.length
        );
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activeIndex, visiblePhotos.length]);

  const categories: CategoryFilter[] = ['All', 'Couple', 'Sanctuary', 'Celebration'];

  return (
    <section id="gallery" className="section-block gallery-section" aria-labelledby="gallery-heading">
      <div className="container">
        <div className="section-head reveal-up">
          <p className="eyebrow">Coastal Vignettes &amp; Keepsakes</p>
          <h2 id="gallery-heading" className="section-title">
            Our Tropical Photo Gallery
          </h2>
          <p className="section-lead">
            Sunlit shoreline moments, our seaside ceremony sanctuary, and bespoke keepsakes setting the tone for June in Guanacaste.
          </p>

          <div className="filter-pills" role="tablist" aria-label="Filter gallery photos">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                role="tab"
                aria-selected={filter === cat}
                className={`filter-pill ${filter === cat ? 'is-active' : ''}`}
                onClick={() => {
                  setFilter(cat);
                  setActiveIndex(null);
                }}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        <div className="gallery-grid">
          {visiblePhotos.map((photo, index) => (
            <figure
              key={photo.id}
              className={`gallery-card gallery-${photo.aspect} reveal-up`}
            >
              <button
                type="button"
                className="gallery-trigger"
                onClick={() => setActiveIndex(index)}
                aria-label={`View ${photo.title} in full detail`}
              >
                <div className="gallery-media">
                  <img src={photo.src} alt={photo.alt} loading="lazy" />
                  <span className="gallery-zoom-badge">
                    <Expand size={15} />
                    <span>Inspect</span>
                  </span>
                </div>
                <figcaption className="gallery-caption">
                  <span className="gallery-cat">{photo.category}</span>
                  <h3>{photo.title}</h3>
                  <p>{photo.caption}</p>
                </figcaption>
              </button>
            </figure>
          ))}
        </div>
      </div>

      {activePhoto && (
        <div
          className="lightbox-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label={activePhoto.title}
          onClick={() => setActiveIndex(null)}
        >
          <div className="lightbox-dialog" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              className="lightbox-close"
              onClick={() => setActiveIndex(null)}
              aria-label="Close photo view"
            >
              <X size={20} />
            </button>

            <div className="lightbox-frame">
              <img src={activePhoto.src} alt={activePhoto.alt} />
            </div>

            <div className="lightbox-footer">
              <div>
                <span className="gallery-cat">{activePhoto.category}</span>
                <h3>{activePhoto.title}</h3>
                <p>{activePhoto.caption}</p>
              </div>
              <div className="lightbox-nav">
                <button
                  type="button"
                  onClick={() =>
                    setActiveIndex((prev) =>
                      prev === null ? 0 : (prev - 1 + visiblePhotos.length) % visiblePhotos.length
                    )
                  }
                  aria-label="Previous image"
                >
                  <ChevronLeft size={20} />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setActiveIndex((prev) =>
                      prev === null ? 0 : (prev + 1) % visiblePhotos.length
                    )
                  }
                  aria-label="Next image"
                >
                  <ChevronRight size={20} />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
