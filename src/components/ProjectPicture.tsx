import { useState } from "react";
import { motion } from "framer-motion";
import ProjectCover from "./ProjectCover";

/** A project's picture. Shows the drawn cover when there is none, or when it no longer loads. */
export default function ProjectPicture({ id, title, src, zoom }: { id: string; title: string; src?: string; zoom?: boolean }) {
  const [failed, setFailed] = useState(false);
  if (!src || failed) return <ProjectCover id={id} />;
  return (
    <motion.img
      whileHover={zoom ? { scale: 1.05 } : undefined}
      transition={{ duration: 0.6 }}
      src={src}
      alt={title}
      onError={() => setFailed(true)}
      className="w-full h-full object-cover"
      referrerPolicy="no-referrer"
    />
  );
}
