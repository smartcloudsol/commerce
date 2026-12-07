import React, { useEffect, useRef, useState } from "react";
import {
  Alert,
  Button,
  Group,
  Modal,
  Select,
  Stack,
  Text,
  Textarea,
  TextInput,
} from "@mantine/core";
import { __ } from "@wordpress/i18n";
import { Node, mergeAttributes } from "@tiptap/core";
import { EditorContent, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import "./email-template-editor.css";

const variables = [
  "senderName",
  "planName",
  "previousPlanName",
  "nextPlanName",
  "effectiveDate",
  "billingUrl",
] as const;
type Variable = (typeof variables)[number];
type RecordValue = {
  template: string;
  locale: string;
  subject: string;
  html: string;
  text: string;
  revision: string | null;
  source: "default" | "custom";
};
type TemplateList = {
  configured: boolean;
  templates: { template: string; label: string; locales: string[] }[];
  variables: { name: string; label: string }[];
  sender: { address: string; identityArn: string } | null;
};
type Client = {
  emailTemplates(): Promise<TemplateList>;
  emailTemplate(template: string, locale: string): Promise<RecordValue>;
  saveEmailTemplate(
    record: RecordValue & { expectedRevision: string | null },
  ): Promise<RecordValue>;
  previewEmailTemplate(
    record: RecordValue,
  ): Promise<{ subject: string; html: string; text: string }>;
};
const pill = Node.create({
  name: "templateVariable",
  group: "inline",
  inline: true,
  atom: true,
  addAttributes() {
    return {
      name: {
        default: "",
        parseHTML: (e) => e.getAttribute("data-name"),
        renderHTML: (attrs) => ({ "data-name": attrs.name }),
      },
    };
  },
  parseHTML() {
    return [{ tag: "span[data-email-variable]" }];
  },
  renderHTML({ HTMLAttributes }) {
    return [
      "span",
      mergeAttributes(HTMLAttributes, {
        "data-email-variable": "true",
        class: "sc-email-variable",
        contenteditable: "false",
      }),
      `{{${HTMLAttributes["data-name"]}}}`,
    ];
  },
});
function bodyParts(html: string) {
  const match = /<body(?:\s[^>]*)?>/i.exec(html);
  if (!match) return { before: "", body: html, after: "" };
  const end = /<\/body\s*>/i.exec(html.slice(match.index + match[0].length));
  if (!end) return { before: "", body: html, after: "" };
  const offset = match.index + match[0].length;
  return {
    before: html.slice(0, offset),
    body: html.slice(offset, offset + end.index),
    after: html.slice(offset + end.index),
  };
}
function toPills(html: string) {
  return html
    .split(/(<[^>]*>)/g)
    .map((part, index) =>
      index % 2
        ? part
        : part.replace(
            /\{\{(senderName|planName|previousPlanName|nextPlanName|effectiveDate|billingUrl)\}\}/g,
            (_m, name) =>
              `<span data-email-variable="true" data-name="${name}">{{${name}}}</span>`,
          ),
    )
    .join("");
}
function fromPills(html: string) {
  return html
    .replace(
      /<span\b[^>]*data-email-variable="true"[^>]*data-name="([A-Za-z]+)"[^>]*>.*?<\/span>/g,
      (_m, name) => `{{${name}}}`,
    )
    .replace(
      /<span\b[^>]*data-name="([A-Za-z]+)"[^>]*data-email-variable="true"[^>]*>.*?<\/span>/g,
      (_m, name) => `{{${name}}}`,
    );
}
function Visual({
  html,
  onChange,
}: {
  html: string;
  onChange: (html: string) => void;
}) {
  const envelope = useRef(bodyParts(html));
  const editor = useEditor({
    extensions: [StarterKit.configure({ link: { openOnClick: false } }), pill],
    content: toPills(envelope.current.body),
    onUpdate: ({ editor }) =>
      onChange(
        envelope.current.before +
          fromPills(editor.getHTML()) +
          envelope.current.after,
      ),
  });
  if (!editor) return null;
  return (
    <Stack gap="xs">
      <Group>
        <Button
          size="xs"
          variant="light"
          onClick={() => editor.chain().focus().toggleBold().run()}
        >
          {__("Bold", "smartcloud-commerce")}
        </Button>
        <Button
          size="xs"
          variant="light"
          onClick={() => editor.chain().focus().toggleItalic().run()}
        >
          {__("Italic", "smartcloud-commerce")}
        </Button>
        <Button
          size="xs"
          variant="light"
          onClick={() => editor.chain().focus().toggleBulletList().run()}
        >
          {__("Bullets", "smartcloud-commerce")}
        </Button>
        <Button
          size="xs"
          variant="light"
          onClick={() => editor.chain().focus().toggleOrderedList().run()}
        >
          {__("Numbered list", "smartcloud-commerce")}
        </Button>
        <Select
          aria-label={__("Insert variable in message", "smartcloud-commerce")}
          placeholder={__("Insert variable", "smartcloud-commerce")}
          value={null}
          data={variables.map((name) => ({ value: name, label: name }))}
          onChange={(name) => {
            if (name && variables.includes(name as Variable))
              editor
                .chain()
                .focus()
                .insertContent({ type: "templateVariable", attrs: { name } })
                .run();
          }}
        />
      </Group>
      <EditorContent className="sc-email-editor" editor={editor} />
    </Stack>
  );
}
export default function EmailTemplateEditor({
  getClient,
  contextKey,
  disabled,
  onDirtyChange,
}: {
  onDirtyChange?: (dirty: boolean) => void;
  getClient: () => Client;
  contextKey: string;
  disabled: boolean;
}) {
  const [list, setList] = useState<TemplateList>();
  const [record, setRecord] = useState<RecordValue>();
  const [dirty, setDirty] = useState(false);
  const [working, setWorking] = useState(false);
  const [error, setError] = useState("");
  const [mode, setMode] = useState<"visual" | "html">("visual");
  const [preview, setPreview] = useState<{
    subject: string;
    html: string;
    text: string;
  }>();
  const [pending, setPending] = useState<{
    template: string;
    locale: string;
  }>();
  const [localeInput, setLocaleInput] = useState("");
  const active = useRef(true),
    generation = useRef(0),
    selection = useRef(0),
    editVersion = useRef(0),
    subjectRef = useRef<HTMLInputElement>(null),
    textRef = useRef<HTMLTextAreaElement>(null),
    latest = useRef({ getClient, contextKey });
  latest.current = { getClient, contextKey };
  useEffect(() => {
    active.current = true;
    return () => {
      active.current = false;
      generation.current++;
    };
  }, []);
  useEffect(() => {
    onDirtyChange?.(dirty);
    return () => onDirtyChange?.(false);
  }, [dirty, onDirtyChange]);
  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);
  const current = (n: number, key: string) =>
    active.current &&
    generation.current === n &&
    latest.current.contextKey === key;
  const refresh = async () => {
    const n = ++generation.current,
      key = contextKey;
    setWorking(true);
    setError("");
    try {
      const result = await getClient().emailTemplates();
      if (current(n, key)) setList(result);
    } catch {
      if (current(n, key))
        setError(
          __(
            "Email templates are unavailable. Check API Settings and the Commerce backend configuration.",
            "smartcloud-commerce",
          ),
        );
    } finally {
      if (current(n, key)) setWorking(false);
    }
  };
  useEffect(() => {
    setList(undefined);
    setRecord(undefined);
    setDirty(false);
    setPreview(undefined);
    if (!disabled) void refresh();
    return () => {
      generation.current++;
    };
  }, [contextKey, disabled]);
  const load = async (template: string, locale: string) => {
    const seq = ++selection.current,
      n = generation.current,
      key = contextKey,
      version = editVersion.current;
    setWorking(true);
    setError("");
    try {
      const value = await getClient().emailTemplate(template, locale);
      if (
        current(n, key) &&
        seq === selection.current &&
        version === editVersion.current
      ) {
        setRecord(value);
        setDirty(false);
        setPreview(undefined);
        setMode("visual");
      }
    } catch {
      if (current(n, key) && seq === selection.current)
        setError(
          __(
            "Could not load this email template. Try again.",
            "smartcloud-commerce",
          ),
        );
    } finally {
      if (current(n, key) && seq === selection.current) setWorking(false);
    }
  };
  const choose = (template: string, locale: string) => {
    if (dirty) {
      setPending({ template, locale });
      return;
    }
    void load(template, locale);
  };
  const edit = (changes: Partial<RecordValue>) => {
    editVersion.current++;
    setRecord((r) => (r ? { ...r, ...changes } : r));
    setDirty(true);
    setPreview(undefined);
  };
  const save = async () => {
    if (!record) return;
    const n = generation.current,
      key = contextKey,
      chosen = record,
      version = editVersion.current;
    setWorking(true);
    setError("");
    try {
      const saved = await getClient().saveEmailTemplate({
        ...chosen,
        expectedRevision: chosen.revision,
      });
      if (current(n, key) && version === editVersion.current) {
        setRecord(saved);
        setDirty(false);
      } else if (current(n, key)) {
        setError(
          __(
            "The saved version changed while you were editing. Copy your draft and reload before saving again.",
            "smartcloud-commerce",
          ),
        );
      }
    } catch (e) {
      if (current(n, key))
        setError(
          (e as { code?: string })?.code === "site_service_conflict" ||
            (e as { status?: number })?.status === 409
            ? __(
                "This template changed elsewhere. Your draft is still here; copy it before reloading.",
                "smartcloud-commerce",
              )
            : __(
                "Could not save this template. Check the Commerce backend and try again.",
                "smartcloud-commerce",
              ),
        );
    } finally {
      if (current(n, key)) setWorking(false);
    }
  };
  const showPreview = async () => {
    if (!record) return;
    const n = generation.current,
      key = contextKey;
    setWorking(true);
    setError("");
    try {
      const result = await getClient().previewEmailTemplate(record);
      if (current(n, key)) setPreview(result);
    } catch {
      if (current(n, key))
        setError(
          __(
            "Could not preview this template. Check the Commerce backend and try again.",
            "smartcloud-commerce",
          ),
        );
    } finally {
      if (current(n, key)) setWorking(false);
    }
  };
  const insert = (field: "subject" | "text", name: string) => {
    if (!record) return;
    const input = field === "subject" ? subjectRef.current : textRef.current;
    const start = input?.selectionStart ?? record[field].length,
      end = input?.selectionEnd ?? start;
    const token = `{{${name}}}`;
    edit({
      [field]: record[field].slice(0, start) + token + record[field].slice(end),
    });
  };
  return (
    <Stack>
      <Text fw={600}>{__("Email templates", "smartcloud-commerce")}</Text>
      <Text size="sm">
        {__(
          "Templates are saved separately from sales setup publication. The sender is configured in the Commerce email adapter.",
          "smartcloud-commerce",
        )}
      </Text>
      {disabled && (
        <Alert>
          {__(
            "Configure the Commerce API in API Settings to manage email templates.",
            "smartcloud-commerce",
          )}
        </Alert>
      )}
      {error && <Alert role="status">{error}</Alert>}
      <Button
        variant="light"
        disabled={disabled || working}
        onClick={() => void refresh()}
      >
        {__("Refresh email templates", "smartcloud-commerce")}
      </Button>
      {list && !list.configured && (
        <Text>
          {__(
            "Set up a Commerce email adapter to enable templates.",
            "smartcloud-commerce",
          )}
        </Text>
      )}
      {list?.sender && (
        <Text size="sm">
          {__("Configured sender", "smartcloud-commerce")}:{" "}
          {list.sender.address}
        </Text>
      )}
      {list?.configured && (
        <>
          <Select
            label={__("Email event", "smartcloud-commerce")}
            data={list.templates.map((t) => ({
              value: t.template,
              label: t.label,
            }))}
            value={record?.template ?? null}
            disabled={working}
            onChange={(v) => {
              if (v) choose(v, record?.locale || "en");
            }}
          />
          <Group align="end">
            <Select
              label={__("Language", "smartcloud-commerce")}
              data={[
                ...new Set([
                  "en",
                  ...(list.templates.find(
                    (t) => t.template === record?.template,
                  )?.locales ?? []),
                  ...(record ? [record.locale] : []),
                ]),
              ]}
              value={record?.locale ?? null}
              disabled={!record || working}
              onChange={(v) => {
                if (v && record) choose(record.template, v);
              }}
            />
            <TextInput
              label={__("Add language", "smartcloud-commerce")}
              value={localeInput}
              onChange={(e) => setLocaleInput(e.currentTarget.value)}
            />
            <Button
              variant="light"
              disabled={
                !record ||
                working ||
                !/^[A-Za-z]{2,3}(?:-[A-Za-z0-9]{2,8})*$/.test(localeInput)
              }
              onClick={() => record && choose(record.template, localeInput)}
            >
              {__("Open language", "smartcloud-commerce")}
            </Button>
          </Group>
        </>
      )}
      {record && (
        <>
          <Text size="sm">
            {record.source === "default"
              ? __("Using default template", "smartcloud-commerce")
              : __("Custom template", "smartcloud-commerce")}
            {dirty ? " · " + __("Unsaved changes", "smartcloud-commerce") : ""}
          </Text>
          <TextInput
            ref={subjectRef}
            label={__("Subject", "smartcloud-commerce")}
            value={record.subject}
            onChange={(e) => edit({ subject: e.currentTarget.value })}
          />
          <Select
            label={__("Insert variable in subject", "smartcloud-commerce")}
            value={null}
            data={[...variables]}
            onChange={(v) => v && insert("subject", v)}
          />
          <Group>
            <Button
              variant={mode === "visual" ? "filled" : "light"}
              onClick={() => setMode("visual")}
            >
              {__("Visual", "smartcloud-commerce")}
            </Button>
            <Button
              variant={mode === "html" ? "filled" : "light"}
              onClick={() => setMode("html")}
            >
              {__("HTML", "smartcloud-commerce")}
            </Button>
          </Group>
          {mode === "visual" ? (
            <Visual
              key={`${record.template}:${record.locale}:${mode}`}
              html={record.html}
              onChange={(html) => edit({ html })}
            />
          ) : (
            <Textarea
              label={__("HTML message", "smartcloud-commerce")}
              autosize
              minRows={8}
              value={record.html}
              onChange={(e) => edit({ html: e.currentTarget.value })}
            />
          )}
          <Textarea
            ref={textRef}
            label={__("Plain text message", "smartcloud-commerce")}
            autosize
            minRows={5}
            value={record.text}
            onChange={(e) => edit({ text: e.currentTarget.value })}
          />
          <Select
            label={__("Insert variable in plain text", "smartcloud-commerce")}
            value={null}
            data={[...variables]}
            onChange={(v) => v && insert("text", v)}
          />
          <Group>
            <Button disabled={working || !dirty} onClick={() => void save()}>
              {__("Save email template", "smartcloud-commerce")}
            </Button>
            <Button
              variant="light"
              disabled={working}
              onClick={() => void showPreview()}
            >
              {__("Preview email", "smartcloud-commerce")}
            </Button>
            <Button
              variant="subtle"
              disabled={working}
              onClick={() => choose(record.template, record.locale)}
            >
              {__("Reload template", "smartcloud-commerce")}
            </Button>
          </Group>
        </>
      )}
      {preview && (
        <Stack>
          <Text fw={600}>{preview.subject}</Text>
          <iframe
            title={__("Email preview", "smartcloud-commerce")}
            sandbox=""
            srcDoc={`<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; img-src data:">${preview.html}`}
          />
          <Textarea
            label={__("Plain text preview", "smartcloud-commerce")}
            readOnly
            value={preview.text}
          />
        </Stack>
      )}
      <Modal
        opened={!!pending}
        onClose={() => setPending(undefined)}
        title={__("Discard unsaved changes?", "smartcloud-commerce")}
        zIndex={100010}
      >
        <Text>
          {__(
            "Your current email draft has not been saved.",
            "smartcloud-commerce",
          )}
        </Text>
        <Group>
          <Button variant="light" onClick={() => setPending(undefined)}>
            {__("Keep editing", "smartcloud-commerce")}
          </Button>
          <Button
            onClick={() => {
              const p = pending;
              setPending(undefined);
              if (p) void load(p.template, p.locale);
            }}
          >
            {__("Discard and continue", "smartcloud-commerce")}
          </Button>
        </Group>
      </Modal>
    </Stack>
  );
}
