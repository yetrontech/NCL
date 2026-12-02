"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import BrandLogo from "@/components/BrandLogo";
import MartaArrow from "@/components/MartaArrow";
import OfferCorners from "@/components/OfferCorners";
import { SiteContentProvider, useCopy, useCopyList } from "@/components/SiteContentProvider";
import type { SiteContentMap } from "@/lib/site-content";

function emphasis(value: string): ReactNode[] {
  return value.split(/(\*[^*]+\*)/g).map((part, index) => {
    if (part.startsWith("*") && part.endsWith("*") && part.length > 2) {
      return <em key={index}>{part.slice(1, -1)}</em>;
    }
    return part;
  });
}

function withPhone(value: string): ReactNode[] {
  return value.split(/(\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4})/g).map((part, index) => {
    const digits = part.replace(/\D/g, "");
    if (digits.length !== 10 && !(digits.length === 11 && digits.startsWith("1"))) return part;
    const href = digits.length === 10 ? `tel:+1${digits}` : `tel:+${digits}`;
    return (
      <a key={index} href={href}>
        {part}
      </a>
    );
  });
}

function blocks(value: string) {
  return value
    .split(/\n\s*\n/)
    .map((block) => block.trim())
    .filter(Boolean)
    .map((block) => {
      const lines = block
        .split("\n")
        .map((line) => line.trim())
        .filter(Boolean);
      return { title: lines[0] || "", body: lines.slice(1).join(" ") };
    })
    .filter((block) => block.title);
}

function TourGiftBody() {
  const copy = useCopy();
  const list = useCopyList();
  const headline = copy("tourgift.headline")
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
  const gifts = list("tourgift.gifts");
  const steps = blocks(copy("tourgift.steps"));
  const includes = list("tourgift.includes");
  const midpoint = Math.ceil(includes.length / 2);
  const includeRows = [includes.slice(0, midpoint), includes.slice(midpoint)].filter((row) => row.length > 0);

  return (
    <div className="guide-page offer2-page has-corners marta-page">
      <OfferCorners />
      <div className="offer2-wrap marta-wrap">
        <Link href="/" className="guide-logo marta-logo" aria-label="New Creation Living">
          <BrandLogo clipId="tourGiftClip" />
        </Link>

        <article className="marta-ad">
          {copy("tourgift.kicker").trim() ? <p className="marta-kicker">{copy("tourgift.kicker")}</p> : null}
          {headline.length ? (
            <h1>
              {headline.map((line) => (
                <span className="marta-line" key={line}>
                  {emphasis(line)}
                </span>
              ))}
            </h1>
          ) : null}
          {copy("tourgift.who").trim() ? <p className="marta-lead marta-who">{copy("tourgift.who")}</p> : null}
          {copy("tourgift.lead").trim() ? <p className="marta-lead">{copy("tourgift.lead")}</p> : null}

          {gifts.length ? (
            <div className="marta-ticket">
              <div>
                {copy("tourgift.pick").trim() ? <span>{copy("tourgift.pick")}</span> : null}
                <ul className="marta-gifts">
                  {gifts.map((gift) => (
                    <li key={gift}>{gift}</li>
                  ))}
                </ul>
              </div>
              <p>
                {copy("tourgift.stamp").trim() ? <span className="marta-stamp">{copy("tourgift.stamp")}</span> : null}
                {copy("tourgift.stamp_note")}
              </p>
            </div>
          ) : null}

          <Link href="/tour-eval" className="guide-offer-cta marta-cta">
            {copy("tourgift.cta").trim() || "Claim my tour gift"}
          </Link>
          {copy("tourgift.aside").trim() ? <p className="marta-aside">{copy("tourgift.aside")}</p> : null}

          {steps.length ? (
            <ol className="marta-steps">
              {steps.map((step, index) => (
                <li key={step.title}>
                  <span>{String(index + 1).padStart(2, "0")}</span>
                  <strong className={index === 0 ? "marta-from" : undefined}>{step.title}</strong>
                  {step.body ? <p>{step.body}</p> : null}
                </li>
              ))}
            </ol>
          ) : null}
          <MartaArrow />

          {includeRows.length ? (
            <div className="marta-offers" aria-label="What the home includes">
              {includeRows.map((row, rowIndex) => (
                <div className="marta-offer-row" key={row[0]}>
                  <div className={rowIndex === 0 ? "marta-offer-track scroll-left" : "marta-offer-track scroll-right"}>
                    {[...row, ...row].map((item, index) => (
                      <span key={`${item}-${index}`} aria-hidden={index >= row.length}>
                        <em aria-hidden="true">✓</em>
                        {item}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          ) : null}

          {copy("tourgift.fine_print").trim() ? (
            <p className="marta-home">{withPhone(copy("tourgift.fine_print"))}</p>
          ) : null}
        </article>
      </div>
    </div>
  );
}

export default function TourGift({ content }: { content: SiteContentMap }) {
  return (
    <SiteContentProvider content={content}>
      <TourGiftBody />
    </SiteContentProvider>
  );
}
