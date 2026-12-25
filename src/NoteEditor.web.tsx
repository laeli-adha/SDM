import React, { useEffect, useRef } from "react";
import Quill from "quill";
import "quill/dist/quill.snow.css";

type Props = {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
};

export default function NoteEditor({ value, onChange, placeholder }: Props) {
  const hostRef = useRef<HTMLDivElement>(null);
  const quillRef = useRef<Quill | null>(null);
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  useEffect(() => {
    if (!hostRef.current) return;
    const quill = new Quill(hostRef.current, {
      theme: "snow",
      placeholder,
      modules: {
        toolbar: [
          ["bold", "italic", "underline"],
          [{ list: "ordered" }, { list: "bullet" }],
          ["link", "clean"],
        ],
      },
    });
    quillRef.current = quill;
    quill.root.innerHTML = value || "";
    quill.on("text-change", () => onChangeRef.current(quill.root.innerHTML));
    return () => {
      quillRef.current = null;
    };
  }, []);

  useEffect(() => {
    const quill = quillRef.current;
    if (quill && quill.root.innerHTML !== (value || "")) {
      quill.root.innerHTML = value || "";
    }
  }, [value]);

  return (
    <div className="quill-editor">
      <div ref={hostRef} />
      <style>{`
        .quill-editor .ql-toolbar.ql-snow { border: 0; border-bottom: 1px solid #e9ece9; padding: 10px 0; }
        .quill-editor .ql-container.ql-snow { border: 0; font: inherit; font-size: 15px; }
        .quill-editor .ql-editor { min-height: 145px; padding: 14px 0; line-height: 1.55; }
        .quill-editor .ql-editor.ql-blank::before { left: 0; color: #a0aaa4; font-style: normal; }
      `}</style>
    </div>
  );
}
