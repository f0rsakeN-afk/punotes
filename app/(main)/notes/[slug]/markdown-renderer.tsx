import ReactMarkdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";

import { sanitizeMarkdownUrl } from "@/lib/markdown";

const markdownComponents: Components = {
  a({ href, children, node, ...props }) {
    void node;
    const safeHref = sanitizeMarkdownUrl(href, "link");
    if (!safeHref) return <span>{children}</span>;
    const isExternal = /^https?:\/\//i.test(safeHref);
    return (
      <a
        {...props}
        href={safeHref}
        {...(isExternal
          ? { target: "_blank", rel: "noopener noreferrer nofollow" }
          : {})}
      >
        {children}
      </a>
    );
  },
  img({ src, alt, node, ...props }) {
    void node;
    const safeSrc = sanitizeMarkdownUrl(
      typeof src === "string" ? src : "",
      "image"
    );
    if (!safeSrc) return null;
    return (
      // eslint-disable-next-line @next/next/no-img-element -- markdown images can point at arbitrary external hosts
      <img
        {...props}
        src={safeSrc}
        alt={alt ?? ""}
        loading="lazy"
        decoding="async"
      />
    );
  },
  table({ children, node, ...props }) {
    void node;
    return (
      <div className="my-4 max-w-full overflow-x-auto">
        <table {...props}>{children}</table>
      </div>
    );
  },
};

export default function MarkdownRenderer({ content }: { content: string }) {
  return (
    <ReactMarkdown
      remarkPlugins={[remarkGfm]}
      skipHtml
      urlTransform={(url, key) =>
        sanitizeMarkdownUrl(url, key === "src" ? "image" : "link")
      }
      components={markdownComponents}
    >
      {content}
    </ReactMarkdown>
  );
}
