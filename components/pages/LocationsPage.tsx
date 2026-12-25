"use client";

import Image from "next/image";
import { scrollToId } from "@/lib/scroll";
import { useCopy, useCopyList } from "@/components/SiteContentProvider";
import {
  LOCATION_GALLERIES,
  type LocationGalleryId,
} from "@/lib/location-galleries";

export default function LocationsPage({
  onWatchVideo,
  onOpenGallery,
}: {
  onWatchVideo: () => void;
  onOpenGallery: (galleryId: LocationGalleryId) => void;
}) {
  const copy = useCopy();
  const copyList = useCopyList();
  const southFultonFeatures = copyList("locations.features");
  const beltlineFeatures = copyList("locations.beltline.features");

  return (
    <div className="page" id="page-locations">
      <section className="band" style={{ paddingTop: 56 }}>
        <div className="wrap">
          <div className="sec-head">
            <span className="eyebrow">{copy("locations.eyebrow")}</span>
            <h2>{copy("locations.title")}</h2>
            <p>{copy("locations.body")}</p>
          </div>

          <div className="loc-card">
            <div className="loc-photo">
              <Image
                src="/img/south-fulton.jpeg"
                alt="South Fulton location property"
                width={1024}
                height={570}
                sizes="(max-width: 900px) 100vw, 480px"
              />
            </div>
            <div className="loc-body">
              <span className="loc-status">{copy("locations.status")}</span>
              <h3>{copy("locations.name")}</h3>
              <div className="loc-feats">
                {southFultonFeatures.map((feat) => (
                  <span className="loc-feat" key={feat}>
                    {feat}
                  </span>
                ))}
              </div>
              <div className="loc-actions">
                <button
                  className="btn btn-primary"
                  type="button"
                  onClick={() => scrollToId("apply-options")}
                >
                  {copy("locations.apply_cta")}
                </button>
                <button
                  className="btn btn-ghost"
                  type="button"
                  onClick={onWatchVideo}
                  style={{ display: "inline-flex", alignItems: "center", gap: 8 }}
                >
                  <svg
                    viewBox="0 0 24 24"
                    fill="currentColor"
                    style={{ width: 18, height: 18, color: "var(--gold)" }}
                  >
                    <polygon points="5 3 19 12 5 21 5 3" />
                  </svg>
                  {copy("locations.video_cta")}
                </button>
              </div>
            </div>
          </div>

          <div className="loc-card">
            <div className="loc-photo">
              <Image
                src="/img/locations/beltline/atlanta-beltline.webp"
                alt="Atlanta BeltLine Access location"
                width={1448}
                height={1086}
                sizes="(max-width: 900px) 100vw, 480px"
              />
            </div>
            <div className="loc-body">
              <span className="loc-status">{copy("locations.status")}</span>
              <h3>{copy("locations.beltline.name")}</h3>
              <div className="loc-feats">
                {beltlineFeatures.map((feat) => (
                  <span className="loc-feat" key={feat}>
                    {feat}
                  </span>
                ))}
              </div>
              <div className="loc-actions">
                <button
                  className="btn btn-primary"
                  type="button"
                  onClick={() => scrollToId("apply-options")}
                >
                  {copy("locations.apply_cta")}
                </button>
                {LOCATION_GALLERIES.beltline.photos.length > 0 ? (
                  <button
                    className="btn btn-ghost"
                    type="button"
                    onClick={() => onOpenGallery("beltline")}
                    style={{ display: "inline-flex", alignItems: "center", gap: 8 }}
                  >
                    <svg
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      style={{ width: 18, height: 18, color: "var(--gold)" }}
                    >
                      <rect x="3" y="5" width="18" height="14" rx="2" />
                      <circle cx="8.5" cy="10" r="1.4" />
                      <path d="M21 16l-5-5-8 8" />
                    </svg>
                    {copy("locations.beltline.gallery_cta")}
                  </button>
                ) : null}
              </div>
            </div>
          </div>

          <div className="expansion-note">
            <h4>{copy("locations.expansion_title")}</h4>
            <p>{copy("locations.expansion_body")}</p>
          </div>
        </div>
      </section>
    </div>
  );
}
