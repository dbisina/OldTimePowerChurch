import { useState } from "react";
import { X, Send } from "lucide-react";
import { SiTelegram } from "react-icons/si";
import { motion, AnimatePresence } from "framer-motion";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";

interface ConnectModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function ConnectModal({ open, onOpenChange }: ConnectModalProps) {
  const { toast } = useToast();
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    serviceDay: "",
    subscribe: true,
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    await new Promise((resolve) => setTimeout(resolve, 1000));
    toast({
      title: "Welcome to Old Time Power Church!",
      description: "Thank you for connecting with us. We will be in touch soon.",
    });
    setFormData({ name: "", email: "", serviceDay: "", subscribe: true });
    setIsSubmitting(false);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="
          /* Fold outer (280px): nearly full width with small insets */
          w-[calc(100vw-16px)] max-w-[calc(100vw-16px)]
          /* xs (360px): comfortable width */
          xs:w-[340px] xs:max-w-[340px]
          /* sm+: standard modal */
          sm:w-[440px] sm:max-w-[440px]
          /* 3xl: scale up slightly */
          3xl:w-[520px] 3xl:max-w-[520px]
          p-0 overflow-hidden border-0 rounded-2xl shadow-2xl bg-background"
        data-testid="modal-connect"
      >
        {/* Gold header */}
        <div className="relative overflow-hidden bg-gradient-to-br from-[#c9890e] via-[#e8a820] to-[#f5c842]
          px-4 xs:px-5 sm:px-6 3xl:px-8
          pt-5 xs:pt-6 sm:pt-7 3xl:pt-8
          pb-6 xs:pb-7 sm:pb-8 3xl:pb-10">
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_80%_80%_at_50%_120%,_rgba(255,255,255,0.15),_transparent)]" />
          <div className="relative">
            <div className="flex items-center justify-between mb-2.5 xs:mb-3">
              <div className="flex items-center gap-1.5 xs:gap-2">
                <span className="text-white/80 text-[9px] xs:text-[10px] sm:text-xs font-semibold tracking-[0.12em] uppercase">
                  Old Time Power Church
                </span>
              </div>
              <button
                onClick={() => onOpenChange(false)}
                className="w-6 h-6 xs:w-7 xs:h-7 rounded-lg bg-white/15 hover:bg-white/25 flex items-center justify-center transition-colors duration-200"
                aria-label="Close"
              >
                <X className="h-3 w-3 xs:h-3.5 xs:w-3.5 text-white" />
              </button>
            </div>
            <DialogHeader className="text-left space-y-1">
              <DialogTitle className="font-serif font-bold text-white tracking-tight leading-none
                text-xl xs:text-2xl 3xl:text-3xl">
                Connect With Us
              </DialogTitle>
              <DialogDescription className="text-white/70 text-xs xs:text-sm 3xl:text-base">
                Join our community and stay updated with sermons, events, and more.
              </DialogDescription>
            </DialogHeader>
          </div>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="px-4 xs:px-5 sm:px-6 3xl:px-8 py-4 xs:py-5 sm:py-6 3xl:py-8 space-y-3 xs:space-y-4">

          {/* Name */}
          <div className="space-y-1 xs:space-y-1.5">
            <Label htmlFor="name" className="text-xs xs:text-sm 3xl:text-base font-medium text-foreground/80">
              Name
            </Label>
            <Input
              id="name"
              placeholder="Your name"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              required
              className="rounded-xl border-border/70 focus:border-primary/50 transition-colors
                h-9 xs:h-10 sm:h-11 3xl:h-12 text-sm 3xl:text-base"
              data-testid="input-connect-name"
            />
          </div>

          {/* Email */}
          <div className="space-y-1 xs:space-y-1.5">
            <Label htmlFor="email" className="text-xs xs:text-sm 3xl:text-base font-medium text-foreground/80">
              Email
            </Label>
            <Input
              id="email"
              type="email"
              placeholder="your@email.com"
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              required
              className="rounded-xl border-border/70 focus:border-primary/50 transition-colors
                h-9 xs:h-10 sm:h-11 3xl:h-12 text-sm 3xl:text-base"
              data-testid="input-connect-email"
            />
          </div>

          {/* Service */}
          <div className="space-y-1 xs:space-y-1.5">
            <Label htmlFor="serviceDay" className="text-xs xs:text-sm 3xl:text-base font-medium text-foreground/80">
              Preferred Service
            </Label>
            <Select
              value={formData.serviceDay}
              onValueChange={(value) => setFormData({ ...formData, serviceDay: value })}
            >
              <SelectTrigger
                id="serviceDay"
                className="rounded-xl border-border/70 h-9 xs:h-10 sm:h-11 3xl:h-12 text-sm 3xl:text-base"
                data-testid="select-connect-service"
              >
                <SelectValue placeholder="Select a service" />
              </SelectTrigger>
              <SelectContent className="rounded-xl">
                <SelectItem value="sunday" className="text-xs xs:text-sm">Sunday - Saviour's Exaltation (8:00 AM)</SelectItem>
                <SelectItem value="tuesday" className="text-xs xs:text-sm">Tuesday - Scripture Expository (5:00 PM)</SelectItem>
                <SelectItem value="friday" className="text-xs xs:text-sm">Friday - Spirit Empowerment (5:00 PM)</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Subscribe */}
          <div className="flex items-center gap-2.5 xs:gap-3 py-0.5">
            <Checkbox
              id="subscribe"
              checked={formData.subscribe}
              onCheckedChange={(checked) => setFormData({ ...formData, subscribe: checked as boolean })}
              className="rounded-md"
              data-testid="checkbox-connect-subscribe"
            />
            <Label htmlFor="subscribe" className="text-xs xs:text-sm 3xl:text-base font-normal text-muted-foreground cursor-pointer leading-snug">
              Subscribe to our newsletter for sermon updates
            </Label>
          </div>

          {/* Actions */}
          <div className="flex flex-col gap-2 xs:gap-2.5 sm:gap-3 pt-1 xs:pt-2">
            <button
              type="submit"
              disabled={isSubmitting}
              className="btn-gold w-full px-5 py-3 xs:py-3.5 text-sm 3xl:text-base
                disabled:opacity-60 disabled:cursor-not-allowed disabled:transform-none"
              data-testid="button-connect-submit"
            >
              <span className="relative z-10 flex items-center justify-center gap-2">
                {isSubmitting ? "Connecting..." : (
                  <><Send className="h-3.5 w-3.5 xs:h-4 xs:w-4" />Connect</>
                )}
              </span>
            </button>

            <div className="flex items-center gap-2 xs:gap-3">
              <div className="flex-1 h-px bg-border" />
              <span className="text-[10px] xs:text-xs text-muted-foreground uppercase tracking-wider font-medium">or</span>
              <div className="flex-1 h-px bg-border" />
            </div>

            <button
              type="button"
              className="w-full flex items-center justify-center gap-2 xs:gap-2.5
                border border-border/60 hover:border-[#0088cc]/40 hover:bg-[#0088cc]/5
                text-foreground/80 hover:text-foreground
                px-5 py-2.5 xs:py-3 3xl:py-3.5
                rounded-xl font-medium text-sm 3xl:text-base
                transition-all duration-200"
              onClick={() => {
                window.open("https://t.me/+OTPC_Group", "_blank");
                toast({ title: "Opening Telegram...", description: "Join our community group" });
              }}
              data-testid="button-connect-telegram"
            >
              <SiTelegram className="h-3.5 w-3.5 xs:h-4 xs:w-4 text-[#0088cc]" />
              Join Our Telegram
            </button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
