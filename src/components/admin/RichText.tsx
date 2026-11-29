"use client";

import { EditorContent, useEditor, useEditorState, type Editor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { useState } from "react";

export function RichText({ initial, onChange }: { initial: string; onChange: (html: string) => void }) {
  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({
        heading: { levels: [2, 3] },
        code: false,
        codeBlock: false,
        link: { openOnClick: false, defaultProtocol: "https" },
      }),
    ],
    content: initial,
    editorProps: {
      attributes: {
        class: "prose-magazine min-h-72 px-5 py-4 focus:outline-none",
        role: "textbox",
        "aria-multiline": "true",
        "aria-label": "Ausführliche Beschreibung",
      },
    },
    onUpdate: ({ editor }) => onChange(editor.isEmpty ? "" : editor.getHTML()),
  });

  return (
    <div className="rounded-2xl border border-sand bg-paper focus-within:border-clay focus-within:ring-2 focus-within:ring-rose">
      {editor && <Toolbar editor={editor} />}
      <EditorContent editor={editor} />
    </div>
  );
}

function Toolbar({ editor }: { editor: Editor }) {
  const [linkValue, setLinkValue] = useState<string | null>(null);
  const active = useEditorState({
    editor,
    selector: ({ editor }) => ({
      h2: editor.isActive("heading", { level: 2 }),
      h3: editor.isActive("heading", { level: 3 }),
      bold: editor.isActive("bold"),
      italic: editor.isActive("italic"),
      bullet: editor.isActive("bulletList"),
      ordered: editor.isActive("orderedList"),
      quote: editor.isActive("blockquote"),
      link: editor.isActive("link"),
    }),
  });

  const chain = () => editor.chain().focus();
  const buttons: [string, boolean, () => void][] = [
    ["Überschrift", active.h2, () => chain().toggleHeading({ level: 2 }).run()],
    ["Zwischentitel", active.h3, () => chain().toggleHeading({ level: 3 }).run()],
    ["Fett", active.bold, () => chain().toggleBold().run()],
    ["Kursiv", active.italic, () => chain().toggleItalic().run()],
    ["• Liste", active.bullet, () => chain().toggleBulletList().run()],
    ["1. Liste", active.ordered, () => chain().toggleOrderedList().run()],
    ["Zitat", active.quote, () => chain().toggleBlockquote().run()],
    ["Link", active.link, () => setLinkValue(editor.getAttributes("link").href ?? "https://")],
  ];

  function applyLink() {
    const href = (linkValue ?? "").trim();
    if (!href || href === "https://") chain().extendMarkRange("link").unsetLink().run();
    else if (editor.state.selection.empty && !active.link)
      chain().insertContent({ type: "text", text: href, marks: [{ type: "link", attrs: { href } }] }).run();
    else chain().extendMarkRange("link").setLink({ href }).run();
    setLinkValue(null);
  }

  return (
    <div className="sticky top-0 z-10 rounded-t-2xl border-b border-sand bg-cream">
      <div className="flex flex-wrap gap-1 p-2" role="toolbar" aria-label="Text formatieren">
        {buttons.map(([label, isActive, run]) => (
          <button
            key={label}
            type="button"
            aria-pressed={isActive}
            onClick={run}
            className={`min-h-9 rounded-lg px-3 text-sm font-semibold ${isActive ? "bg-brown text-cream" : "text-brown hover:bg-beige"}`}
          >
            {label}
          </button>
        ))}
        <button type="button" onClick={() => chain().undo().run()} className="ml-auto min-h-9 rounded-lg px-3 text-sm text-cocoa hover:bg-beige">
          Rückgängig
        </button>
      </div>
      {linkValue !== null && (
        <div className="flex flex-wrap gap-2 border-t border-sand p-2">
          <input
            autoFocus
            aria-label="Link-Adresse"
            value={linkValue}
            onChange={(e) => setLinkValue(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); applyLink(); } }}
            className="input min-w-0 flex-1 py-1.5"
          />
          <button type="button" onClick={applyLink} className="btn-dark">Übernehmen</button>
          <button type="button" onClick={() => setLinkValue(null)} className="btn-quiet">Abbrechen</button>
        </div>
      )}
    </div>
  );
}
