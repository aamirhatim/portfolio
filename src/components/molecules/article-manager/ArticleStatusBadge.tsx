import { Badge } from "../../../design/components";

export type ArticleStatus = "published" | "unpublished" | "none";

export interface ArticleStatusBadgeProps {
  status: ArticleStatus;
}

/**
 * Editorial status badge mapping article publishing state to v10 semantic variants.
 */
export function ArticleStatusBadge({ status }: ArticleStatusBadgeProps) {
  if (status === "published") {
    return (
      <Badge variant="success" size="sm" dot>
        Published
      </Badge>
    );
  }

  if (status === "unpublished") {
    return (
      <Badge variant="warning" size="sm" dot>
        Unpublished
      </Badge>
    );
  }

  return (
    <Badge variant="neutral" size="sm">
      No Article
    </Badge>
  );
}
