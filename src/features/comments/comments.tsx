"use client";

import { ArrowUp01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import Link from "next/link";
import { type ReactNode, useId, useState, useTransition } from "react";

import { Avatar } from "@/components/avatar";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  addComment,
  type CommentResult,
  deleteComment,
  editComment,
  reportComment,
  voteComment,
} from "@/features/comments/actions";
import type { CommentView } from "@/features/comments/queries";
import { MAX_COMMENT_LENGTH, reportReasons } from "@/features/comments/rules";
import { cn } from "@/lib/utils";

const textButton =
  "rounded-sm text-sm font-medium text-muted-foreground outline-none hover:text-foreground hover:underline focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-50";

interface CommentFormProps {
  label: string;
  placeholder: string;
  submitLabel: string;
  initial?: string;
  autoFocus?: boolean;
  onSend: (body: string) => Promise<CommentResult>;
  onDone?: () => void;
  onCancel?: () => void;
}

/** The box to write in: a new comment, a reply, or a comment being edited. */
function CommentForm({
  label,
  placeholder,
  submitLabel,
  initial = "",
  autoFocus,
  onSend,
  onDone,
  onCancel,
}: CommentFormProps) {
  const id = useId();
  const [body, setBody] = useState(initial);
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();
  const left = MAX_COMMENT_LENGTH - body.length;

  return (
    <form
      className="flex flex-col gap-2"
      onSubmit={(event) => {
        event.preventDefault();
        if (body.trim() === "") {
          setError("Escreva o comentário.");
          return;
        }
        setError(undefined);
        startTransition(async () => {
          const result = await onSend(body);
          if (result.ok) {
            setBody("");
            onDone?.();
          } else {
            setError(result.error);
          }
        });
      }}
    >
      <label htmlFor={id} className="sr-only">
        {label}
      </label>
      <Textarea
        id={id}
        value={body}
        rows={3}
        // Opened by the person's own click on "Responder" or "Editar".

        autoFocus={autoFocus}
        maxLength={MAX_COMMENT_LENGTH}
        placeholder={placeholder}
        aria-invalid={error ? true : undefined}
        aria-describedby={`${id}-help`}
        onChange={(event) => {
          setBody(event.currentTarget.value);
        }}
      />
      <div className="flex flex-wrap items-center gap-2">
        <Button type="submit" disabled={pending}>
          {pending ? "A enviar…" : submitLabel}
        </Button>
        {onCancel && (
          <Button type="button" variant="ghost" onClick={onCancel}>
            Cancelar
          </Button>
        )}
        <p id={`${id}-help`} className="ml-auto text-sm text-muted-foreground">
          {error ? (
            <span role="alert" className="font-medium text-destructive">
              {error}
            </span>
          ) : (
            left <= 200 && `Restam ${left} caracteres`
          )}
        </p>
      </div>
    </form>
  );
}

function VoteButton({ comment, signedIn }: { comment: CommentView; signedIn: boolean }) {
  const [state, setState] = useState({ score: comment.score, voted: comment.voted });
  // Newer numbers from the server replace what is on screen.
  const [seen, setSeen] = useState({ score: comment.score, voted: comment.voted });
  if (seen.score !== comment.score || seen.voted !== comment.voted) {
    setSeen({ score: comment.score, voted: comment.voted });
    setState({ score: comment.score, voted: comment.voted });
  }
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();
  const label = state.voted ? "Retirar o voto neste comentário" : "Votar a favor deste comentário";

  if (!signedIn) {
    return (
      <Link
        href="/entrar"
        className={cn(textButton, "flex items-center gap-1")}
        title="Entre para votar"
      >
        <HugeiconsIcon
          icon={ArrowUp01Icon}
          strokeWidth={2.5}
          className="size-4"
          aria-hidden="true"
        />
        <span className="tabular-nums">{state.score}</span>
        <span className="sr-only"> votos. Entre para votar</span>
      </Link>
    );
  }
  return (
    <>
      <button
        type="button"
        disabled={comment.mine || pending}
        aria-pressed={state.voted}
        aria-label={`${label} (${state.score})`}
        title={comment.mine ? "Não pode votar no seu comentário" : label}
        className={cn(
          "flex items-center gap-1 rounded-full border px-2 py-0.5 text-sm font-semibold tabular-nums outline-none focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed",
          state.voted
            ? "border-lime bg-lime text-navy"
            : "bg-background text-muted-foreground enabled:hover:border-foreground/40 enabled:hover:text-foreground",
          comment.mine && "opacity-60",
        )}
        onClick={() => {
          const before = state;
          setError(undefined);
          setState({ voted: !before.voted, score: before.score + (before.voted ? -1 : 1) });
          startTransition(async () => {
            const result = await voteComment({ commentId: comment.id });
            if (result.ok) {
              setState({ score: result.score, voted: result.voted });
            } else {
              setState(before);
              setError(result.error);
            }
          });
        }}
      >
        <HugeiconsIcon
          icon={ArrowUp01Icon}
          strokeWidth={2.5}
          className="size-4"
          aria-hidden="true"
        />
        {state.score}
      </button>
      {error && (
        <span role="alert" className="text-sm text-destructive">
          {error}
        </span>
      )}
    </>
  );
}

function Report({ commentId, onClose }: { commentId: string; onClose: () => void }) {
  const id = useId();
  const [reason, setReason] = useState("");
  const [message, setMessage] = useState<{ ok: boolean; text: string }>();
  const [pending, startTransition] = useTransition();

  if (message?.ok) {
    return (
      <p role="status" className="mt-2 text-sm font-medium">
        {message.text}
      </p>
    );
  }
  return (
    <form
      className="mt-2 flex flex-wrap items-center gap-2 rounded-lg border bg-background p-3"
      onSubmit={(event) => {
        event.preventDefault();
        startTransition(async () => {
          const result = await reportComment({ commentId, reason });
          setMessage(
            result.ok
              ? { ok: true, text: "Denúncia enviada. A equipa da Plura vai ver este comentário." }
              : { ok: false, text: result.error },
          );
        });
      }}
    >
      <label htmlFor={id} className="text-sm font-medium">
        Porque denuncia?
      </label>
      <select
        id={id}
        required
        value={reason}
        className="h-9 rounded-lg border border-input bg-background px-2 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
        onChange={(event) => {
          setReason(event.currentTarget.value);
        }}
      >
        <option value="">Escolha um motivo</option>
        {reportReasons.map((item) => (
          <option key={item.value} value={item.value}>
            {item.label}
          </option>
        ))}
      </select>
      <Button type="submit" size="sm" disabled={pending}>
        Enviar denúncia
      </Button>
      <Button type="button" size="sm" variant="ghost" onClick={onClose}>
        Cancelar
      </Button>
      {message && (
        <p role="alert" className="w-full text-sm font-medium text-destructive">
          {message.text}
        </p>
      )}
    </form>
  );
}

interface CommentProps {
  comment: CommentView;
  projectId: string;
  signedIn: boolean;
  /** Replies cannot be answered: the conversation goes one level deep. */
  canReply: boolean;
  children?: ReactNode;
}

function Comment({ comment, projectId, signedIn, canReply, children }: CommentProps) {
  const [mode, setMode] = useState<"read" | "reply" | "edit" | "delete" | "report">("read");
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();
  const read = () => {
    setMode("read");
  };

  if (comment.state !== "ok") {
    return (
      <li id={`comentario-${comment.id}`} className="flex flex-col gap-3">
        <p className="rounded-lg border border-dashed px-3 py-2 text-sm text-muted-foreground italic">
          {comment.state === "deleted"
            ? "Comentário apagado por quem o escreveu."
            : "Comentário ocultado pela equipa da Plura."}
        </p>
        {children}
      </li>
    );
  }

  const name = comment.author?.name ?? "Conta apagada";
  return (
    <li id={`comentario-${comment.id}`} className="flex scroll-mt-24 flex-col gap-3">
      <article className="flex gap-3">
        <Avatar name={name} image={comment.author?.image ?? null} className="size-9 text-sm" />
        <div className="min-w-0 flex-1">
          <p className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-sm">
            {comment.author?.username ? (
              <Link
                href={`/@${comment.author.username}`}
                className="rounded-sm font-semibold outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/50"
              >
                {name}
              </Link>
            ) : (
              <span className="font-semibold">{name}</span>
            )}
            {comment.byCreator && (
              <span className="rounded-full bg-lime/60 px-2 py-0.5 text-xs font-semibold">
                Criador
              </span>
            )}
            <span className="text-muted-foreground">
              {comment.when}
              {comment.edited && " · editado"}
            </span>
          </p>

          {mode === "edit" ? (
            <div className="mt-2">
              <CommentForm
                label="Editar o comentário"
                placeholder="Escreva o comentário"
                submitLabel="Guardar"
                initial={comment.body}
                autoFocus
                onSend={(body) => editComment({ commentId: comment.id, body })}
                onDone={read}
                onCancel={read}
              />
            </div>
          ) : (
            <p className="mt-1 leading-7 break-words whitespace-pre-line">{comment.body}</p>
          )}

          {mode !== "edit" && (
            <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1">
              <VoteButton comment={comment} signedIn={signedIn} />
              {signedIn && canReply && (
                <button
                  type="button"
                  className={textButton}
                  aria-expanded={mode === "reply"}
                  onClick={() => {
                    setMode(mode === "reply" ? "read" : "reply");
                  }}
                >
                  Responder
                </button>
              )}
              {comment.mine && (
                <>
                  <button
                    type="button"
                    className={textButton}
                    onClick={() => {
                      setMode("edit");
                    }}
                  >
                    Editar
                  </button>
                  <button
                    type="button"
                    className={textButton}
                    onClick={() => {
                      setError(undefined);
                      setMode("delete");
                    }}
                  >
                    Apagar
                  </button>
                </>
              )}
              {signedIn && !comment.mine && (
                <button
                  type="button"
                  className={textButton}
                  aria-expanded={mode === "report"}
                  onClick={() => {
                    setMode(mode === "report" ? "read" : "report");
                  }}
                >
                  Denunciar
                </button>
              )}
            </div>
          )}

          {mode === "delete" && (
            <div className="mt-2 flex flex-wrap items-center gap-2 rounded-lg border bg-background p-3 text-sm">
              <p className="font-medium">Apagar este comentário?</p>
              <Button
                type="button"
                size="sm"
                variant="destructive"
                disabled={pending}
                onClick={() => {
                  startTransition(async () => {
                    const result = await deleteComment({ commentId: comment.id });
                    if (!result.ok) {
                      setError(result.error);
                    }
                  });
                }}
              >
                Sim, apagar
              </Button>
              <Button type="button" size="sm" variant="ghost" onClick={read}>
                Não
              </Button>
              {error && (
                <p role="alert" className="w-full font-medium text-destructive">
                  {error}
                </p>
              )}
            </div>
          )}
          {mode === "report" && <Report commentId={comment.id} onClose={read} />}
          {mode === "reply" && (
            <div className="mt-3">
              <CommentForm
                label={`Responder a ${name}`}
                placeholder={`Responder a ${name}`}
                submitLabel="Responder"
                autoFocus
                onSend={(body) => addComment({ projectId, parentId: comment.id, body })}
                onDone={read}
                onCancel={read}
              />
            </div>
          )}
        </div>
      </article>
      {children}
    </li>
  );
}

interface CommentsProps {
  projectId: string;
  comments: CommentView[];
  /** Signed in and through onboarding: able to write, vote and report. */
  signedIn: boolean;
  /** Where someone without a session is sent to get one. */
  signInHref: string;
}

/** The conversation under a project: the box to write in, then every comment with its replies. */
export function Comments({ projectId, comments, signedIn, signInHref }: CommentsProps) {
  return (
    <div className="flex flex-col gap-6">
      {signedIn ? (
        <CommentForm
          label="Escrever um comentário"
          placeholder="O que achou deste projecto? Uma pergunta, uma sugestão, uma experiência."
          submitLabel="Comentar"
          onSend={(body) => addComment({ projectId, body })}
        />
      ) : (
        <p className="rounded-lg border bg-background px-4 py-3 text-sm">
          <Link href={signInHref} className="font-semibold underline underline-offset-4">
            Entre na sua conta
          </Link>{" "}
          para comentar, responder e votar.
        </p>
      )}
      {comments.length === 0 ? (
        <p className="text-muted-foreground">
          Ainda ninguém comentou. {signedIn && "O primeiro comentário pode ser o seu."}
        </p>
      ) : (
        <ul className="flex flex-col gap-6">
          {comments.map((comment) => (
            <Comment
              key={comment.id}
              comment={comment}
              projectId={projectId}
              signedIn={signedIn}
              canReply
            >
              {comment.replies.length > 0 && (
                <ul className="ml-4 flex flex-col gap-5 border-l pl-4 sm:ml-12">
                  {comment.replies.map((reply) => (
                    <Comment
                      key={reply.id}
                      comment={reply}
                      projectId={projectId}
                      signedIn={signedIn}
                      canReply={false}
                    />
                  ))}
                </ul>
              )}
            </Comment>
          ))}
        </ul>
      )}
    </div>
  );
}
