"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import type { FeaturedProduct, DesignTransform } from "@/lib/types";
import { formatCents } from "@/lib/pricing";
import { useCart } from "@/lib/cart-context";

const STAGE_SIZE = 480;

export function DesignStudio({ product }: { product: FeaturedProduct }) {
  const router = useRouter();
  const { addItem } = useCart();

  const [photoDataUrl, setPhotoDataUrl] = useState<string | null>(null);
  const photoImgRef = useRef<HTMLImageElement | null>(null);
  const mockupImgRef = useRef<HTMLImageElement | null>(null);
  const [mockupReady, setMockupReady] = useState(false);

  const [transform, setTransform] = useState<DesignTransform>({
    x: 0.5,
    y: 0.5,
    scale: 1,
    rotationDeg: 0,
  });
  const [petName, setPetName] = useState("");
  const [variantId, setVariantId] = useState(
    product.variants.find((v) => v.isDefault)?.id ?? product.variants[0]?.id
  );
  const [quantity, setQuantity] = useState(1);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [added, setAdded] = useState(false);

  const stageCanvasRef = useRef<HTMLCanvasElement>(null);
  const draggingRef = useRef(false);
  const dragOriginRef = useRef({ x: 0, y: 0, tx: 0.5, ty: 0.5 });

  const boxAspect = product.printArea.widthPx / product.printArea.heightPx;
  const box =
    boxAspect >= 1
      ? { w: STAGE_SIZE * 0.6, h: (STAGE_SIZE * 0.6) / boxAspect }
      : { w: STAGE_SIZE * 0.6 * boxAspect, h: STAGE_SIZE * 0.6 };
  const boxX = (STAGE_SIZE - box.w) / 2;
  const boxY = (STAGE_SIZE - box.h) / 2;

  // Load mockup background image.
  useEffect(() => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      mockupImgRef.current = img;
      setMockupReady(true);
    };
    img.onerror = () => setMockupReady(true); // still allow drawing without it
    img.src = product.mockupImageUrl;
  }, [product.mockupImageUrl]);

  const draw = useCallback(() => {
    const canvas = stageCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.clearRect(0, 0, STAGE_SIZE, STAGE_SIZE);

    // Background mockup (contained).
    ctx.fillStyle = "#f4ede4";
    ctx.fillRect(0, 0, STAGE_SIZE, STAGE_SIZE);
    const mockup = mockupImgRef.current;
    if (mockup) {
      const scale = Math.min(STAGE_SIZE / mockup.width, STAGE_SIZE / mockup.height);
      const w = mockup.width * scale;
      const h = mockup.height * scale;
      ctx.drawImage(mockup, (STAGE_SIZE - w) / 2, (STAGE_SIZE - h) / 2, w, h);
    }

    // Print area box outline.
    ctx.save();
    ctx.strokeStyle = "rgba(0,0,0,0.35)";
    ctx.setLineDash([6, 5]);
    ctx.strokeRect(boxX, boxY, box.w, box.h);
    ctx.restore();

    // Clip to print area and draw the pet photo + name.
    ctx.save();
    ctx.beginPath();
    ctx.rect(boxX, boxY, box.w, box.h);
    ctx.clip();

    const photo = photoImgRef.current;
    if (photo) {
      const shortSide = Math.min(box.w, box.h);
      const baseScale = shortSide / Math.min(photo.width, photo.height);
      const drawScale = baseScale * transform.scale;
      const centerX = boxX + transform.x * box.w;
      const centerY = boxY + transform.y * box.h;

      ctx.translate(centerX, centerY);
      ctx.rotate((transform.rotationDeg * Math.PI) / 180);
      ctx.drawImage(
        photo,
        (-photo.width * drawScale) / 2,
        (-photo.height * drawScale) / 2,
        photo.width * drawScale,
        photo.height * drawScale
      );
      ctx.setTransform(1, 0, 0, 1, 0, 0);
    } else {
      ctx.fillStyle = "rgba(0,0,0,0.35)";
      ctx.font = "16px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("Upload a photo to begin", boxX + box.w / 2, boxY + box.h / 2);
    }

    if (petName.trim()) {
      ctx.fillStyle = "rgba(0,0,0,0.85)";
      ctx.font = "bold 22px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(petName.trim(), boxX + box.w / 2, boxY + box.h - 14);
    }

    ctx.restore();
  }, [box.h, box.w, boxX, boxY, petName, transform]);

  // Load the uploaded pet photo.
  useEffect(() => {
    if (!photoDataUrl) {
      photoImgRef.current = null;
      return;
    }
    const img = new Image();
    img.onload = () => {
      photoImgRef.current = img;
      draw();
    };
    img.src = photoDataUrl;
  }, [photoDataUrl, draw]);

  useEffect(() => {
    draw();
  }, [draw, mockupReady]);

  function handleFile(file: File) {
    setError(null);
    if (!file.type.startsWith("image/")) {
      setError("Please choose an image file.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setPhotoDataUrl(reader.result as string);
      setTransform({ x: 0.5, y: 0.5, scale: 1, rotationDeg: 0 });
    };
    reader.readAsDataURL(file);
  }

  function onPointerDown(e: React.PointerEvent<HTMLCanvasElement>) {
    if (!photoImgRef.current) return;
    const rect = e.currentTarget.getBoundingClientRect();
    draggingRef.current = true;
    dragOriginRef.current = {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
      tx: transform.x,
      ty: transform.y,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
  }

  function onPointerMove(e: React.PointerEvent<HTMLCanvasElement>) {
    if (!draggingRef.current) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const px = e.clientX - rect.left;
    const py = e.clientY - rect.top;
    const dx = (px - dragOriginRef.current.x) / box.w;
    const dy = (py - dragOriginRef.current.y) / box.h;
    setTransform((t) => ({
      ...t,
      x: clamp01(dragOriginRef.current.tx + dx),
      y: clamp01(dragOriginRef.current.ty + dy),
    }));
  }

  function onPointerUp(e: React.PointerEvent<HTMLCanvasElement>) {
    draggingRef.current = false;
    e.currentTarget.releasePointerCapture(e.pointerId);
  }

  async function handleAddToCart() {
    if (!photoImgRef.current) {
      setError("Upload a photo of your pet first.");
      return;
    }
    const variant = product.variants.find((v) => v.id === variantId);
    if (!variant) {
      setError("Pick a size/option first.");
      return;
    }

    setSaving(true);
    setError(null);
    try {
      const artDataUrl = renderPrintReadyArt(
        photoImgRef.current,
        transform,
        petName,
        product.printArea.widthPx,
        product.printArea.heightPx
      );

      let printifyImageId: string | null = null;
      if (product.isLive) {
        const res = await fetch("/api/upload-design", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            fileName: `${product.slug}-${Date.now()}.png`,
            dataUrl: artDataUrl,
          }),
        });
        if (!res.ok) throw new Error("Upload failed");
        const json = await res.json();
        printifyImageId = json.id;
      }

      const previewImageUrl = safeStageSnapshot(stageCanvasRef.current) ?? artDataUrl;

      addItem({
        id: crypto.randomUUID(),
        productSlug: product.slug,
        productName: product.name,
        blueprintId: product.blueprintId,
        printProviderId: product.printProviderId,
        variantId: variant.id,
        variantTitle: variant.title,
        priceCents: variant.priceCents,
        quantity,
        petName: petName.trim(),
        previewImageUrl,
        printifyImageId,
        placement: product.printArea.placement,
      });

      setAdded(true);
      setTimeout(() => router.push("/cart"), 500);
    } catch (err) {
      console.error(err);
      setError("Something went wrong saving your design. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="grid md:grid-cols-2 gap-10">
      <div>
        <canvas
          ref={stageCanvasRef}
          width={STAGE_SIZE}
          height={STAGE_SIZE}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          className="w-full max-w-[480px] aspect-square rounded-2xl border border-black/10 bg-white touch-none cursor-grab active:cursor-grabbing"
        />
        <p className="text-xs text-black/50 mt-2">
          Drag the photo to reposition it inside the dashed print area.
        </p>
        {!product.isLive && (
          <p className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2 mt-3">
            Demo mode: connect a Printify API key to make this a real,
            auto-fulfilled product.
          </p>
        )}
      </div>

      <div className="flex flex-col gap-5">
        <div>
          <h1 className="text-2xl font-bold">{product.name}</h1>
          <p className="text-black/60 mt-1">{product.description}</p>
        </div>

        <label className="block">
          <span className="text-sm font-medium">Pet photo</span>
          <input
            type="file"
            accept="image/*"
            onChange={(e) => e.target.files?.[0] && handleFile(e.target.files[0])}
            className="mt-1 block w-full text-sm file:mr-3 file:rounded-full file:border-0 file:bg-[var(--color-accent)] file:text-white file:px-4 file:py-2 file:font-medium"
          />
        </label>

        <div className="grid grid-cols-2 gap-4">
          <label className="block">
            <span className="text-sm font-medium">Size</span>
            <span className="block text-xs text-black/50">{transform.scale.toFixed(2)}x</span>
            <input
              type="range"
              min={0.5}
              max={2.5}
              step={0.01}
              value={transform.scale}
              onChange={(e) =>
                setTransform((t) => ({ ...t, scale: Number(e.target.value) }))
              }
              className="w-full"
            />
          </label>
          <label className="block">
            <span className="text-sm font-medium">Rotate</span>
            <span className="block text-xs text-black/50">{transform.rotationDeg}°</span>
            <input
              type="range"
              min={-45}
              max={45}
              step={1}
              value={transform.rotationDeg}
              onChange={(e) =>
                setTransform((t) => ({ ...t, rotationDeg: Number(e.target.value) }))
              }
              className="w-full"
            />
          </label>
        </div>

        <label className="block">
          <span className="text-sm font-medium">Pet&apos;s name (optional)</span>
          <input
            type="text"
            maxLength={20}
            value={petName}
            onChange={(e) => setPetName(e.target.value)}
            placeholder="e.g. Biscuit"
            className="mt-1 w-full rounded-lg border border-black/15 px-3 py-2"
          />
        </label>

        {product.variants.length > 1 && (
          <label className="block">
            <span className="text-sm font-medium">Option</span>
            <select
              value={variantId}
              onChange={(e) => setVariantId(Number(e.target.value))}
              className="mt-1 w-full rounded-lg border border-black/15 px-3 py-2"
            >
              {product.variants.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.title} — {formatCents(v.priceCents)}
                </option>
              ))}
            </select>
          </label>
        )}

        <label className="block w-32">
          <span className="text-sm font-medium">Quantity</span>
          <input
            type="number"
            min={1}
            max={20}
            value={quantity}
            onChange={(e) => setQuantity(Math.max(1, Number(e.target.value)))}
            className="mt-1 w-full rounded-lg border border-black/15 px-3 py-2"
          />
        </label>

        {error && <p className="text-sm text-red-600">{error}</p>}

        <button
          onClick={handleAddToCart}
          disabled={saving}
          className="rounded-full bg-[var(--color-accent)] text-white px-8 py-3 font-semibold hover:opacity-90 transition disabled:opacity-50"
        >
          {saving ? "Saving design…" : added ? "Added! ✓" : "Add to cart"}
        </button>
      </div>
    </div>
  );
}

function clamp01(n: number): number {
  return Math.min(1, Math.max(0, n));
}

function renderPrintReadyArt(
  photo: HTMLImageElement,
  transform: DesignTransform,
  petName: string,
  widthPx: number,
  heightPx: number
): string {
  const canvas = document.createElement("canvas");
  canvas.width = widthPx;
  canvas.height = heightPx;
  const ctx = canvas.getContext("2d");
  if (!ctx) return "";

  const shortSide = Math.min(widthPx, heightPx);
  const baseScale = shortSide / Math.min(photo.width, photo.height);
  const drawScale = baseScale * transform.scale;
  const centerX = transform.x * widthPx;
  const centerY = transform.y * heightPx;

  ctx.save();
  ctx.translate(centerX, centerY);
  ctx.rotate((transform.rotationDeg * Math.PI) / 180);
  ctx.drawImage(
    photo,
    (-photo.width * drawScale) / 2,
    (-photo.height * drawScale) / 2,
    photo.width * drawScale,
    photo.height * drawScale
  );
  ctx.restore();

  if (petName.trim()) {
    ctx.fillStyle = "rgba(0,0,0,0.85)";
    ctx.font = `bold ${Math.round(heightPx * 0.06)}px system-ui, sans-serif`;
    ctx.textAlign = "center";
    ctx.fillText(petName.trim(), widthPx / 2, heightPx - heightPx * 0.04);
  }

  return canvas.toDataURL("image/png");
}

function safeStageSnapshot(canvas: HTMLCanvasElement | null): string | null {
  if (!canvas) return null;
  try {
    return canvas.toDataURL("image/png");
  } catch {
    return null; // cross-origin mockup tainted the canvas; caller falls back
  }
}
