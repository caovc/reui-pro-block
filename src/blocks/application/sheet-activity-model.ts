export type ThreadComment = {
  id: string;
  author: string;
  time: string;
  body: string;
  reactions: number;
  reacted: boolean;
  resolved: boolean;
  replyTo?: string;
  attachment?: File;
};

const messages: [string, string, number, number][] = [
  ["Maya Stone", "Who will walk the customer through sign-in during the pilot?", 4, 2],
  ["Leo Grant", "The rollout plan now includes a support handoff.", 8, 0],
  ["Nora Chen", "Please add the onboarding checklist to the release notes.", 14, 1],
  ["Ava Reed", "Can we trim the introduction to two lines?", 22, 0],
  ["Leo Grant", "I'll send the revised estimate to the design team.", 31, 0],
  ["Samir Park", "The retention dates match the agreement. Ready for review.", 44, 3],
];
export const participants = [...new Set(messages.map(([author]) => author))];

export type ThreadState = {
  comments: ThreadComment[];
  removed?: { comment: ThreadComment; nextId?: string };
  sequence: number;
};
export function initialThread(): ThreadState {
  return {
    sequence: messages.length + 1,
    comments: messages.map(([author, body, minutes, reactions], index) => ({
      id: "review-" + (messages.length - index),
      author,
      body,
      time: minutes + " minutes ago",
      reactions,
      reacted: false,
      resolved: false,
    })),
  };
}

type ThreadAction =
  | { type: "post"; body: string; attachment?: File; replyTo?: string }
  | { type: "react" | "resolve" | "remove"; id: string }
  | { type: "resolve-all"; resolved: boolean }
  | { type: "undo" };

export function updateThread(state: ThreadState, action: ThreadAction): ThreadState {
  switch (action.type) {
    case "post": {
      const body = action.body.trim();
      if (!body && !action.attachment) return state;
      const comment: ThreadComment = {
        id: "local-" + state.sequence,
        author: "You",
        time: "Just now",
        body,
        reactions: 0,
        reacted: false,
        resolved: false,
        attachment: action.attachment,
        replyTo: state.comments.find((item) => item.id === action.replyTo)?.id,
      };
      return { ...state, sequence: state.sequence + 1, comments: [comment, ...state.comments] };
    }
    case "remove": {
      const index = state.comments.findIndex((item) => item.id === action.id);
      if (index < 0) return state;
      const removed = { comment: state.comments[index], nextId: state.comments[index + 1]?.id };
      return {
        ...state,
        removed,
        comments: state.comments.filter((item) => item.id !== action.id),
      };
    }
    case "undo": {
      if (!state.removed) return state;
      const { comment, nextId } = state.removed;
      const comments = [...state.comments];
      const index = comments.findIndex((item) => item.id === nextId);
      comments.splice(index < 0 ? comments.length : index, 0, comment);
      return { ...state, comments, removed: undefined };
    }
    case "resolve-all":
      return {
        ...state,
        comments: state.comments.map((comment) => ({ ...comment, resolved: action.resolved })),
      };
    case "react":
    case "resolve":
      return {
        ...state,
        comments: state.comments.map((comment) => {
          if (comment.id !== action.id) return comment;
          return action.type === "resolve"
            ? { ...comment, resolved: !comment.resolved }
            : {
                ...comment,
                reacted: !comment.reacted,
                reactions: comment.reactions + (comment.reacted ? -1 : 1),
              };
        }),
      };
  }
}

export function threadLink(url: string, commentId?: string) {
  const link = new URL(url);
  if (commentId) link.searchParams.set("comment", commentId);
  else link.searchParams.delete("comment");
  return link.href;
}
