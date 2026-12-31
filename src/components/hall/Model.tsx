import { Component, lazy, ReactNode, Suspense, useEffect, useRef, useState } from "react";

const DataHall = lazy(() => import("./DataHall"));

/** If 3D isn't available, the text around it still tells the story. */
class Quiet extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() { return this.state.failed ? null : this.props.children; }
}

/** Fetches the 3D code only when the model is about to be seen. */
export default function Model({ progress, focus, close }: { progress?: Record<string, number>; focus: string; close?: boolean }) {
  const box = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(false);
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setNear(true); io.disconnect(); } }, { rootMargin: "500px" });
    if (box.current) io.observe(box.current);
    return () => io.disconnect();
  }, []);
  return (
    <div className="model" ref={box}>
      {near && <Quiet><Suspense fallback={null}><DataHall progress={progress} focus={focus} close={close} /></Suspense></Quiet>}
    </div>
  );
}
