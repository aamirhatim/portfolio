import { Component, ErrorInfo, ReactNode } from "react";
import { Button, Callout, PaperSheet } from "../../design/components";

export interface ErrorBoundaryProps {
  children: ReactNode;
  fallbackTitle?: string;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

/**
 * React error boundary preventing unexpected render errors (e.g. malformed Firestore blocks)
 * from crashing the entire SPA.
 */
export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error("Unhandled render error:", error, info.componentStack);
  }

  handleReset = (): void => {
    this.setState({ hasError: false });
  };

  render(): ReactNode {
    if (this.state.hasError) {
      return (
        <div className="py-12 px-4 sm:px-8 lg:px-0 w-full flex justify-center">
          <PaperSheet as="section" padding="editorial" className="max-w-lg w-full">
            <div className="flex flex-col gap-5">
              <Callout
                variant="error"
                title={this.props.fallbackTitle ?? "Something went wrong"}
              >
                An unexpected error interrupted rendering. You can try again or reload the page.
              </Callout>
              <div className="flex flex-wrap items-center gap-3">
                <Button variant="primary" onClick={this.handleReset}>
                  Try Again
                </Button>
                <Button variant="secondary" onClick={() => window.location.reload()}>
                  Reload Page
                </Button>
              </div>
            </div>
          </PaperSheet>
        </div>
      );
    }

    return this.props.children;
  }
}
