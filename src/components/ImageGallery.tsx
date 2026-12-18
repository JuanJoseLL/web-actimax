"use client";

import Image from "next/image";
import {
  ChevronLeftIcon,
  ChevronRightIcon,
  ExpandIcon,
  Minimize2Icon,
  PlayIcon,
  XIcon,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import type { ProductVideo } from "@/lib/taxonomia";

type GalleryItem =
  | { kind: "image"; src: string }
  | { kind: "video"; video: ProductVideo };

/** Portada del video a un ancho razonable: Shopify la guarda a tamaño completo. */
function posterUrl(video: ProductVideo, width: number): string | undefined {
  if (video.poster === null) return undefined;
  return `${video.poster}${video.poster.includes("?") ? "&" : "?"}width=${width}`;
}

export function ImageGallery({
  images,
  videos = [],
  alt,
}: {
  images: string[];
  videos?: ProductVideo[];
  alt: string;
}) {
  /* Las fotos van primero: la primera es el LCP de la ficha y la que usan las
     tarjetas y el SEO. Los videos cierran la galería. */
  const items: GalleryItem[] = [
    ...images.map((src) => ({ kind: "image" as const, src })),
    ...videos.map((video) => ({ kind: "video" as const, video })),
  ];
  const [active, setActive] = useState(0);
  const [zoomOpen, setZoomOpen] = useState(false);
  const [zoomed, setZoomed] = useState(false);
  const galleryRef = useRef<HTMLDivElement>(null);
  const zoomViewportRef = useRef<HTMLDivElement>(null);
  const main = items[active] ?? items[0];

  /* Un video que se sigue oyendo después de deslizar a la foto siguiente (o
     detrás de la vista ampliada) es un error, no una función. */
  useEffect(() => {
    const gallery = galleryRef.current;
    if (gallery === null) return;
    gallery.querySelectorAll("video").forEach((video) => {
      if (zoomOpen || Number(video.dataset.index) !== active) video.pause();
    });
  }, [active, zoomOpen]);

  useEffect(() => {
    const viewport = zoomViewportRef.current;
    if (!zoomed || viewport === null) return;

    viewport.scrollTo({
      left: (viewport.scrollWidth - viewport.clientWidth) / 2,
      top: (viewport.scrollHeight - viewport.clientHeight) / 2,
    });
  }, [zoomed]);

  function selectImage(index: number) {
    const gallery = galleryRef.current;
    setActive(index);
    setZoomed(false);
    gallery?.scrollTo({ left: index * gallery.clientWidth });
  }

  function openZoom(index: number) {
    setActive(index);
    setZoomed(false);
    setZoomOpen(true);
  }

  return (
    <>
      <div>
        {items.length > 0 ? (
          <div className="relative">
            <div
              ref={galleryRef}
              onScroll={(event) => {
                const gallery = event.currentTarget;
                const next = Math.round(gallery.scrollLeft / gallery.clientWidth);
                setActive(Math.max(0, Math.min(next, items.length - 1)));
              }}
              /* En móvil la caja es 4:3 y nunca más de media pantalla: con la
                 foto cuadrada a ancho completo, precio y botón quedaban a un
                 scroll entero del H1. En escritorio vuelve al cuadrado. */
              className="product-gallery-scroll flex aspect-[4/3] max-h-[48vh] snap-x snap-mandatory overflow-x-auto overscroll-x-contain scroll-smooth rounded-xl bg-muted ring-1 ring-border motion-reduce:scroll-auto lg:aspect-square lg:max-h-none"
            >
              {items.map((item, index) =>
                item.kind === "video" ? (
                  /* El video no abre la vista ampliada al tocarlo: el toque es
                     para sus propios controles (y trae pantalla completa). */
                  <div
                    key={`${item.video.url}-${index}`}
                    className="relative h-full w-full shrink-0 snap-center overflow-hidden bg-tinta"
                  >
                    <video
                      data-index={index}
                      src={item.video.url}
                      poster={posterUrl(item.video, 900)}
                      controls
                      playsInline
                      preload="none"
                      aria-label={`Video de ${alt}`}
                      className="h-full w-full object-contain"
                    />
                  </div>
                ) : (
                <button
                  type="button"
                  key={`${item.src}-${index}`}
                  onClick={() => openZoom(index)}
                  aria-label={`Ampliar imagen ${index + 1} de ${items.length}: ${alt}`}
                  className="group relative block h-full w-full shrink-0 snap-center cursor-zoom-in overflow-hidden"
                >
                  {/* La primera foto es el LCP de la ficha: precarga + prioridad
                      alta. Las fotos son cuadradas, así que en la caja 4:3 de
                      móvil ocupan el 75% del ancho; pedir 100vw traía un
                      candidato más pesado del necesario. */}
                  <Image
                    src={item.src}
                    alt={index === 0 ? alt : `${alt}, imagen ${index + 1}`}
                    fill
                    preload={index === 0}
                    fetchPriority={index === 0 ? "high" : undefined}
                    sizes="(min-width: 1280px) 580px, (min-width: 1024px) 50vw, 75vw"
                    className="object-contain p-3 mix-blend-multiply transition-transform duration-300 group-hover:scale-[1.02] sm:p-8"
                  />
                  <span className="pointer-events-none absolute bottom-3 right-3 flex min-h-9 items-center gap-2 rounded-full bg-background/90 px-3 font-mono text-[10px] font-bold uppercase tracking-wider text-foreground shadow-sm backdrop-blur-sm">
                    <ExpandIcon className="size-4" />
                    Ampliar
                  </span>
                </button>
                ),
              )}
            </div>
            {items.length > 1 ? (
              /* Contador dentro de la caja (y no debajo) para no empujar el
                 botón de compra bajo el pliegue en móvil. */
              <p
                aria-live="polite"
                className="pointer-events-none absolute bottom-3 left-3 rounded-full bg-background/90 px-2.5 py-1.5 font-mono text-[10px] font-bold uppercase tracking-wider text-tinta/70 shadow-sm backdrop-blur-sm sm:hidden"
              >
                {active + 1} / {items.length} · Desliza
              </p>
            ) : null}
          </div>
        ) : (
          <div className="aspect-[4/3] max-h-[48vh] rounded-xl bg-muted ring-1 ring-border lg:aspect-square lg:max-h-none" />
        )}

        {items.length > 1 ? (
          <>
            <div className="product-gallery-scroll mt-3 hidden gap-2 overflow-x-auto pb-1 sm:flex">
              {items.map((item, index) => (
                <Button
                  type="button"
                  key={`${item.kind === "video" ? item.video.url : item.src}-${index}`}
                  onClick={() => selectImage(index)}
                  aria-label={
                    item.kind === "video"
                      ? `Ver video, elemento ${index + 1} de ${items.length}`
                      : `Ver imagen ${index + 1} de ${items.length}`
                  }
                  aria-pressed={index === active}
                  variant="outline"
                  size="icon"
                  className={`relative h-20 w-20 shrink-0 overflow-hidden rounded-md bg-muted p-0 transition-all ${
                    index === active
                      ? "border-primary ring-2 ring-primary"
                      : "opacity-70 hover:opacity-100"
                  }`}
                >
                  {item.kind === "video" ? (
                    <>
                      {item.video.poster !== null ? (
                        <Image
                          src={item.video.poster}
                          alt=""
                          fill
                          sizes="80px"
                          className="object-cover"
                        />
                      ) : null}
                      <span className="absolute inset-0 flex items-center justify-center bg-tinta/35">
                        <PlayIcon className="size-6 fill-white text-white" />
                      </span>
                    </>
                  ) : (
                    <Image
                      src={item.src}
                      alt=""
                      fill
                      sizes="80px"
                      className="object-contain p-1.5 mix-blend-multiply"
                    />
                  )}
                </Button>
              ))}
            </div>
          </>
        ) : null}
      </div>

      <Dialog
        open={zoomOpen}
        onOpenChange={(open) => {
          setZoomOpen(open);
          if (!open) setZoomed(false);
        }}
      >
        <DialogContent
          showCloseButton={false}
          className="inset-0 flex h-dvh w-screen max-w-none translate-x-0 translate-y-0 flex-col gap-0 rounded-none bg-tinta p-0 text-white ring-0 sm:max-w-none"
        >
          <DialogTitle className="sr-only">Galería ampliada de {alt}</DialogTitle>
          <DialogDescription className="sr-only">
            Elemento {active + 1} de {items.length}. Usa el botón de zoom para ampliar la imagen.
          </DialogDescription>

          <div className="relative z-10 flex min-h-16 shrink-0 items-center justify-between gap-2 border-b border-white/15 bg-tinta/95 px-3 pt-[env(safe-area-inset-top)] sm:px-5">
            <p className="min-w-0 truncate font-mono text-[11px] font-bold uppercase tracking-wider text-white/70">
              {active + 1} / {items.length} · {alt}
            </p>
            <div className="flex shrink-0 items-center gap-1">
              {main?.kind === "image" ? (
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={() => setZoomed((current) => !current)}
                  className="text-white hover:bg-white/10 hover:text-white"
                  aria-label={zoomed ? "Ajustar imagen a la pantalla" : "Ampliar imagen dos veces"}
                >
                  {zoomed ? <Minimize2Icon /> : <ExpandIcon />}
                </Button>
              ) : null}
              <DialogClose asChild>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="text-white hover:bg-white/10 hover:text-white"
                  aria-label="Cerrar imagen ampliada"
                >
                  <XIcon />
                </Button>
              </DialogClose>
            </div>
          </div>

          <div
            ref={zoomViewportRef}
            className="product-gallery-zoom relative min-h-0 flex-1 overflow-auto overscroll-contain bg-tinta"
          >
            {main?.kind === "video" ? (
              <video
                key={main.video.url}
                src={main.video.url}
                poster={posterUrl(main.video, 900)}
                controls
                playsInline
                preload="metadata"
                aria-label={`Video de ${alt}`}
                className="h-full max-h-[calc(100dvh-4rem)] w-full object-contain"
              />
            ) : main !== undefined ? (
              <button
                type="button"
                onClick={() => setZoomed((current) => !current)}
                className={`relative block ${
                  zoomed
                    ? "h-[200dvh] w-[200vw] cursor-zoom-out"
                    : "h-full min-h-[calc(100dvh-4rem)] w-full cursor-zoom-in"
                }`}
                aria-label={zoomed ? "Reducir imagen" : "Ampliar imagen dos veces"}
              >
                <Image
                  src={main.src}
                  alt={`${alt}, imagen ${active + 1} ampliada`}
                  fill
                  sizes={zoomed ? "200vw" : "100vw"}
                  className="object-contain p-3 sm:p-6"
                />
              </button>
            ) : null}
          </div>

          {items.length > 1 ? (
            <div className="pointer-events-none absolute inset-x-0 top-1/2 z-10 flex -translate-y-1/2 justify-between px-2 sm:px-5">
              <Button
                type="button"
                variant="outline"
                size="icon"
                disabled={active === 0}
                onClick={() => selectImage(active - 1)}
                className="pointer-events-auto border-white/25 bg-tinta/75 text-white hover:bg-tinta hover:text-white"
                aria-label="Ver imagen anterior"
              >
                <ChevronLeftIcon />
              </Button>
              <Button
                type="button"
                variant="outline"
                size="icon"
                disabled={active === items.length - 1}
                onClick={() => selectImage(active + 1)}
                className="pointer-events-auto border-white/25 bg-tinta/75 text-white hover:bg-tinta hover:text-white"
                aria-label="Ver imagen siguiente"
              >
                <ChevronRightIcon />
              </Button>
            </div>
          ) : null}
        </DialogContent>
      </Dialog>
    </>
  );
}
