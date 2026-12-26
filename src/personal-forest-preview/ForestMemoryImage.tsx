import { useLayoutEffect, useRef } from "react";
import HoverImageList from "@/components/smoothui/hover-image-list";
import { forestMemoryRevision } from "@/scene/forest/forestMemoryRevisions";
import type { ForestTreeHover } from "@/scene/forest/ForestCamera";
import type { ForestMemory } from "@/scene/forest/forestState";

const images = import.meta.glob<string>("../assets/forest-memory/*.webp", {
  eager: true,
  import: "default",
  query: "?url",
});
const imageWidth = 272;
const imageHeight = 204;
const gap = 16;

export function ForestMemoryImage({
  record,
  hover,
  width,
  height,
}: {
  record: ForestMemory;
  hover: ForestTreeHover;
  width: number;
  height: number;
}) {
  const preview = useRef<HTMLDivElement>(null);
  const revision = forestMemoryRevision(record.taskId, record.taskTitle);
  const image = revision && images[`../assets/forest-memory/work-${revision[2]}.webp`];
  useLayoutEffect(() => {
    const row = preview.current?.querySelector("button");
    if (!row) return;
    row.tabIndex = -1;
    // Forward the canvas hover through the list's existing focus reveal without moving focus.
    row.dispatchEvent(new FocusEvent("focusin", { bubbles: true }));
  }, [image]);
  if (!revision || !image) return null;

  const left = hover.x + gap + imageWidth <= width ? hover.x + gap : hover.x - imageWidth - gap;
  const top = hover.y + gap + imageHeight <= height ? hover.y + gap : hover.y - imageHeight - gap;
  return (
    <div
      aria-hidden="true"
      className="forest-memory-image"
      ref={preview}
      style={{
        left: Math.max(gap, Math.min(left, width - imageWidth - gap)),
        top: Math.max(gap, Math.min(top, height - imageHeight - gap)),
        width: imageWidth,
      }}
    >
      <HoverImageList
        key={image}
        className="forest-memory-image-list"
        items={[{ id: image, title: record.taskTitle, image, alt: revision[3] }]}
        imageSize={imageWidth}
        follow={false}
        revealMode="fixed"
      />
    </div>
  );
}
