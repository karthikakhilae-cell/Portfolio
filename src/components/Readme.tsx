import ReactMarkdown, { defaultUrlTransform } from "react-markdown";
import remarkGfm from "remark-gfm";

/** A repository's README as an article: GitHub tables, and pictures and links that point back to the repository. */
export default function Readme({ text, link }: { text: string; link: string }) {
  const repo = link.replace("https://github.com/", "");
  return (
    <ReactMarkdown
      skipHtml
      remarkPlugins={[remarkGfm]}
      urlTransform={(url, key) => {
        const own = !/^([a-z][a-z\d+.-]*:|\/\/|#)/i.test(url);
        const file = url.replace(/^\.?\//, "");
        return defaultUrlTransform(!own ? url : key === "src" ? `https://raw.githubusercontent.com/${repo}/HEAD/${file}` : `https://github.com/${repo}/blob/HEAD/${file}`);
      }}
      components={{
        // the page already has its main heading
        h1: ({ node, ...props }) => <h2 {...props} className="readme-title" />,
        a: ({ node, ...props }) => <a {...props} target="_blank" rel="noopener noreferrer" />,
        table: ({ node, ...props }) => <div className="overflow-x-auto"><table {...props} /></div>,
        img: ({ node, ...props }) =>
          String(props.src).includes("img.shields.io") ? (
            <img {...props} className="readme-badge" loading="lazy" referrerPolicy="no-referrer" />
          ) : (
            <img {...props} className="w-full rounded-xl my-6" loading="lazy" referrerPolicy="no-referrer" />
          ),
      }}
    >
      {text}
    </ReactMarkdown>
  );
}
