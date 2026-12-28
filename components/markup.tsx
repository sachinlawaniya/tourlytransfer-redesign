import { createElement, type ReactNode } from "react";

export type MarkupNode = string | {
  tag: string;
  attrs: Record<string, string>;
  children: MarkupNode[];
};

const propNames: Record<string, string> = {
  class: "className", for: "htmlFor", autocomplete: "autoComplete", fetchpriority: "fetchPriority",
  tabindex: "tabIndex", readonly: "readOnly", maxlength: "maxLength", minlength: "minLength",
  colspan: "colSpan", rowspan: "rowSpan", novalidate: "noValidate", contenteditable: "contentEditable",
};
const booleanAttributes = new Set(["hidden", "required", "disabled", "multiple", "checked", "selected", "readonly", "autofocus", "open", "novalidate"]);
function cssObject(value: string) {
  return Object.fromEntries(value.split(";").flatMap((part) => {
    const split = part.indexOf(":");
    if (split < 0) return [];
    const name = part.slice(0, split).trim();
    const camel = name.startsWith("--") ? name : name.replace(/-([a-z])/g, (_, c: string) => c.toUpperCase());
    return [[camel, part.slice(split + 1).trim()]];
  }));
}

export function attrsToProps(tag: string, attrs: Record<string, string>): Record<string, unknown> {
  const props: Record<string, unknown> = {};
  for (const [name, value] of Object.entries(attrs)) {
    if (name === "style") props.style = cssObject(value);
    else if (name === "checked") props.defaultChecked = true;
    else if (name === "value" && ["input", "select", "textarea"].includes(tag)) props.defaultValue = value;
    else if (booleanAttributes.has(name)) props[propNames[name] ?? name] = true;
    else props[propNames[name] ?? name] = value;
  }
  return props;
}

// Convert imported semantic HTML nodes into real React elements on the server.
// No iframe, raw HTML injection, or static HTML file is used to display the routes.
function renderNode(node: MarkupNode, key: string): ReactNode {
  if (typeof node === "string") return node;
  const props: Record<string, unknown> = { key, ...attrsToProps(node.tag, node.attrs) };
  const children = node.children.map((child, index) => renderNode(child, `${key}.${index}`));
  return children.length === 0 ? createElement(node.tag, props) : createElement(node.tag, props, ...children);
}
export function Markup({ tree }: { tree: MarkupNode }) {
  return <>{renderNode(tree, "node")}</>;
}
