"use client";

import type { ReactNode } from "react";
import { Icon } from "../../lib/icon/icon";
import { Button } from "../button";
import { Progress } from "../progress";
import { type AttachmentProps, attachmentStyles, uploadError } from "./styles";

function FileIcon() {
  return <Icon name="file" />;
}

function ImageIcon() {
  return <Icon name="image" />;
}

function AlertIcon() {
  return <Icon name="alert-circle" />;
}

function CloseIcon() {
  return <Icon name="x" />;
}

/**
 * A file or picture added to a prompt or shown in a message, with its upload progress or error.
 * Without `onRemove` it is read only. `children` replace the sentence shown beside a failed upload.
 */
export function Attachment({
  name,
  detail,
  kind = "file",
  src,
  href,
  progress,
  error,
  onRemove,
  className,
  children,
}: AttachmentProps & { children?: ReactNode; className?: string }) {
  const failed = Boolean(error);
  const uploading = !failed && progress !== undefined;
  const styles = attachmentStyles({ kind, failed });
  const remove = onRemove ? (
    <Button
      variant="ghost"
      size="icon"
      aria-label={`Remove ${name}`}
      onClick={onRemove}
      className={src && !failed && !uploading ? styles.thumbnailRemove() : styles.remove()}
    >
      <CloseIcon />
    </Button>
  ) : null;
  const state = failed ? "error" : uploading ? "uploading" : undefined;

  // A picture with nothing to report: a thumbnail in the prompt, or the picture in a message.
  if (kind === "image" && src && !failed && !uploading) {
    if (onRemove) {
      return (
        <div data-slot="attachment" data-kind="image" className={styles.root({ className })}>
          <div data-slot="attachment-thumbnail" className={styles.thumbnail()}>
            <img src={src} alt={name} className={styles.thumbnailImage()} />
            {remove}
          </div>
        </div>
      );
    }
    const picture = <img src={src} alt={name} loading="lazy" className={styles.picture()} />;
    return (
      <div data-slot="attachment" data-kind="image" className={styles.root({ className })}>
        {href ? (
          <a href={href} className={styles.pictureLink()}>
            {picture}
          </a>
        ) : (
          picture
        )}
      </div>
    );
  }

  const shownDetail = failed ? error : uploading ? `Uploading · ${Math.round(progress)}%` : detail;
  return (
    <div
      data-slot="attachment"
      data-kind={kind}
      data-state={state}
      className={styles.root({ className })}
    >
      <div data-slot="attachment-chip" className={styles.chip()}>
        <span data-slot="attachment-preview" className={styles.preview()}>
          {failed ? (
            <AlertIcon />
          ) : src ? (
            <img src={src} alt="" className={styles.previewImage()} />
          ) : kind === "image" ? (
            <ImageIcon />
          ) : (
            <FileIcon />
          )}
        </span>
        <span className={styles.text()}>
          {href && !failed ? (
            <a
              href={href}
              data-slot="attachment-name"
              className={styles.name({ class: styles.link() })}
            >
              {name}
            </a>
          ) : (
            <span data-slot="attachment-name" className={styles.name()}>
              {name}
            </span>
          )}
          {shownDetail ? (
            <span data-slot="attachment-detail" className={styles.detail()}>
              {shownDetail}
            </span>
          ) : null}
        </span>
        {remove}
        {uploading ? (
          <Progress
            value={progress}
            size="sm"
            label={`Uploading ${name}`}
            className={styles.progress()}
          />
        ) : null}
      </div>
      {failed ? (
        <p role="alert" data-slot="attachment-error" className={styles.message()}>
          {children ?? uploadError(name, error as string)}
        </p>
      ) : null}
    </div>
  );
}
