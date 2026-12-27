import { useState } from "react";
import { CheckCheck, Download, ListFilter } from "lucide-react";
import { Badge } from "@/components/reui/badge";
import { Rating } from "@/components/reui/rating";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { BlockMeta } from "@/data/types";
import { downloadFile } from "@/lib/download";
import { cn } from "@/lib/utils";
import { tempoNotifications } from "@/templates/workflow/tempo-notifications-data";
import "@/templates/workflow/tempo-notifications.css";
import NotificationsFeed, {
  type NotificationsFeedItem,
} from "./navbar-variants/toolbars/notifications";
import { useNotificationsFeedModel } from "./navbar-variants/toolbars/notification-feed-model";

const timeline = [
  "Bricklane project timeline",
  "",
  "Jan 4   Review access requirements",
  "Jan 8   Test the pilot workspace",
  "Jan 11  Share rollout notes",
].join("\n");
const attachment = { name: "timeline.txt", size: timeline.length + " B" };
const unreadIds = ["tempo-approval", "tempo-shared", "tempo-assigned"];
const items: NotificationsFeedItem[] = tempoNotifications.map((item) => ({
  ...item,
  unread: unreadIds.includes(item.id),
  kind: item.id === "tempo-feedback-received" ? "rating" : item.kind,
  attachment: item.attachment ? attachment : undefined,
}));
const actionFeedback: Record<string, string> = {
  Approve: "Release approved in this preview.",
  Join: "Attendance confirmed in this preview.",
  Decline: "Event declined in this preview.",
  Later: "Feedback deferred for this session.",
};
type Detail = { id: string; view: "attachment" | "rating" | "review" };

export default function NotificationsSheet(_props: { block: BlockMeta; onClose: () => void }) {
  const model = useNotificationsFeedModel(items);
  const [detail, setDetail] = useState<Detail | null>(null);
  const [rating, setRating] = useState(0);
  const unread = items.filter(
    (item) => !model.dismissedIds.includes(item.id) && !model.readIds.includes(item.id),
  ).length;
  const unreadOnly = model.filter === "unread";
  function markRead(id: string) {
    if (!model.readIds.includes(id)) model.toggleRead(id);
  }
  function action(id: string, command: string) {
    if (command === "Review" || command === "Rate") {
      setRating(0);
      setDetail({ id, view: command === "Review" ? "review" : "rating" });
      markRead(id);
    } else {
      model.performLocalAction(id, command, actionFeedback[command]);
    }
  }
  function download() {
    downloadFile(attachment.name, timeline, "text/plain;charset=utf-8");
  }
  return (
    <>
      <div className="flex shrink-0 flex-wrap items-center gap-2 border-b px-3 py-2">
        <Badge variant={unread ? "default" : "secondary"} aria-live="polite" aria-atomic>
          {unread} unread
        </Badge>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label="Show unread notifications"
          aria-pressed={unreadOnly}
          title={unreadOnly ? "Show all notifications" : "Show unread notifications"}
          className="ml-auto aria-pressed:bg-muted"
          onClick={() => model.setFilter(unreadOnly ? "all" : "unread")}
        >
          <ListFilter />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          disabled={!unread}
          onClick={model.markAllRead}
        >
          <CheckCheck />
          Mark all as read
        </Button>
      </div>
      <div
        className={cn(
          "min-h-0 min-w-0 flex-1",
          // Base sizes the content to fit its longest row. The sheet must be
          // able to wrap a filename while keeping the download control visible.
          "[&_[data-slot=scroll-area-viewport]>div]:block! [&_[data-slot=scroll-area-viewport]>div]:min-w-0!",
          "[&_.tempo-notification-item]:px-3! [&_.tempo-notification-item]:py-3!",
          "[&_.tempo-notification-title]:pr-11! [&_.tempo-notification-title]:text-sm! [&_.tempo-notification-title]:font-medium!",
          "[&_.tempo-notification-description]:text-sm! [&_.tempo-notification-controls]:right-2! [&_.tempo-notification-controls]:top-2!",
        )}
      >
        <NotificationsFeed
          variant="embedded"
          items={items}
          model={{ ...model, performLocalAction: action }}
          onAttachment={(item, mode) => {
            markRead(item.id);
            if (mode === "download") download();
            else setDetail({ id: item.id, view: "attachment" });
          }}
        />
      </div>
      <Dialog
        open={detail !== null}
        onOpenChange={(open) => {
          if (!open) setDetail(null);
        }}
      >
        {detail && (
          <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>
                {detail.view === "attachment"
                  ? attachment.name
                  : detail.view === "review"
                    ? "Review release"
                    : "Rate the dashboard"}
              </DialogTitle>
              <DialogDescription>
                {detail.view === "attachment"
                  ? "Preview the local project plan."
                  : detail.view === "review"
                    ? "Design System v2.0 is ready for preview approval."
                    : "Choose a rating from one to five. Your feedback stays in this preview."}
              </DialogDescription>
            </DialogHeader>
            {detail.view === "attachment" ? (
              <pre className="rounded-md bg-muted p-3 font-mono text-xs whitespace-pre-wrap">
                {timeline}
              </pre>
            ) : detail.view === "review" ? (
              <ul className="list-disc space-y-2 pl-5 text-sm">
                <li>Contrast and keyboard checks passed.</li>
                <li>Release notes include the migration steps.</li>
                <li>Approval updates this notification only.</li>
              </ul>
            ) : (
              <Rating editable size="lg" rating={rating} onRatingChange={setRating} />
            )}
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setDetail(null)}>
                Cancel
              </Button>
              {detail.view === "attachment" ? (
                <Button type="button" onClick={download}>
                  <Download />
                  Download
                </Button>
              ) : detail.view === "review" ? (
                <Button
                  type="button"
                  onClick={() => {
                    action(detail.id, "Approve");
                    setDetail(null);
                  }}
                >
                  Approve
                </Button>
              ) : (
                <Button
                  type="button"
                  disabled={!rating}
                  onClick={() => {
                    model.performLocalAction(
                      detail.id,
                      "Rate",
                      `Rated ${rating} out of 5 in this preview.`,
                    );
                    setDetail(null);
                  }}
                >
                  Save rating
                </Button>
              )}
            </DialogFooter>
          </DialogContent>
        )}
      </Dialog>
    </>
  );
}
