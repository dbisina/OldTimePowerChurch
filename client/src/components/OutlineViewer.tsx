import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";

interface OutlineViewerProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  byline: string;
  content: string;
}

export function OutlineViewer({ isOpen, onClose, title, byline, content }: OutlineViewerProps) {
  const download = () => {
    const url = URL.createObjectURL(new Blob([`${title}\n${byline}\n\n${content}`], { type: "text/plain" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = `${title.replace(/[^\w\s-]/g, "").trim()} - outline.txt`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-3xl max-h-[84vh] flex flex-col rounded-none border-[var(--o-line2)] bg-[var(--o-card)]">
        <DialogTitle className="serif text-3xl font-normal">{title}</DialogTitle>
        <DialogDescription className="eyebrow">{byline}</DialogDescription>
        <div className="flex-1 overflow-y-auto whitespace-pre-wrap serif text-lg leading-relaxed border-y border-[var(--o-line)] py-4">
          {content}
        </div>
        <button type="button" className="chip self-start" onClick={download}>
          (download outline)
        </button>
      </DialogContent>
    </Dialog>
  );
}
