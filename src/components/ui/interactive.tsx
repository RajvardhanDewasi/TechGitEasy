"use client";
import {
  AlertDialog,
  Dialog as Modal,
  DropdownMenu as Menu,
  Popover as Pop,
  Tabs as Tab,
  Tooltip as Tip,
  Toast as Message,
} from "radix-ui";
import { Command } from "cmdk";
import { Search, X } from "lucide-react";
import { useState, type ReactNode, type ReactElement } from "react";
import { Button } from "./button";

type Item = { label: string; action: () => void };
type Trigger = { trigger: ReactElement };
export function Dropdown({ trigger, items }: Trigger & { items: Item[] }) {
  return (
    <Menu.Root>
      <Menu.Trigger asChild>{trigger}</Menu.Trigger>
      <Menu.Portal>
        <Menu.Content collisionPadding={12} className="floating menu-list" sideOffset={6}>
          {items.map((item) => (
            <Menu.Item key={item.label} onSelect={item.action}>
              {item.label}
            </Menu.Item>
          ))}
        </Menu.Content>
      </Menu.Portal>
    </Menu.Root>
  );
}
export function Tabs({
  label,
  items,
}: {
  label: string;
  items: { name: string; content: ReactNode }[];
}) {
  return (
    <Tab.Root defaultValue={items[0]?.name}>
      <Tab.List className="tab-list" aria-label={label}>
        {items.map(({ name }) => (
          <Tab.Trigger value={name} key={name}>
            {name}
          </Tab.Trigger>
        ))}
      </Tab.List>
      {items.map(({ name, content }) => (
        <Tab.Content key={name} value={name} className="tab-page">
          {content}
        </Tab.Content>
      ))}
    </Tab.Root>
  );
}
export function Tooltip({ trigger, text }: Trigger & { text: string }) {
  return (
    <Tip.Provider delayDuration={250}>
      <Tip.Root>
        <Tip.Trigger asChild>{trigger}</Tip.Trigger>
        <Tip.Portal>
          <Tip.Content className="floating hint" sideOffset={6} collisionPadding={10}>
            {text}
          </Tip.Content>
        </Tip.Portal>
      </Tip.Root>
    </Tip.Provider>
  );
}
export function Popover({
  trigger,
  label,
  children,
}: Trigger & { label: string; children: ReactNode }) {
  return (
    <Pop.Root>
      <Pop.Trigger asChild>{trigger}</Pop.Trigger>
      <Pop.Portal>
        <Pop.Content
          className="floating pop"
          sideOffset={8}
          collisionPadding={12}
          aria-label={label}
        >
          {children}
        </Pop.Content>
      </Pop.Portal>
    </Pop.Root>
  );
}

type PanelProps = {
  trigger?: ReactElement;
  title: string;
  description: string;
  children?: ReactNode;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  sheet?: boolean;
  className?: string;
  onCloseAutoFocus?: (event: Event) => void;
};
export function Dialog({
  trigger,
  title,
  description,
  children,
  open,
  onOpenChange,
  sheet,
  className = "",
  onCloseAutoFocus,
}: PanelProps) {
  return (
    <Modal.Root open={open} onOpenChange={onOpenChange}>
      {trigger && <Modal.Trigger asChild>{trigger}</Modal.Trigger>}
      <Modal.Portal>
        <Modal.Overlay className="scrim" />
        <Modal.Content
          className={(sheet ? "dialog sheet " : "dialog ") + className}
          onCloseAutoFocus={onCloseAutoFocus}
        >
          <Modal.Title className="type-card pr-9">{title}</Modal.Title>
          <Modal.Description className="mt-2 mb-5">{description}</Modal.Description>
          {children}
          <Modal.Close asChild>
            <Button
              iconOnly
              variant="ghost"
              aria-label="Close"
              className="absolute top-3 right-3"
            >
              <X size={17} />
            </Button>
          </Modal.Close>
        </Modal.Content>
      </Modal.Portal>
    </Modal.Root>
  );
}
export function Sheet(props: Omit<PanelProps, "sheet">) {
  return <Dialog {...props} sheet />;
}
export function Confirmation({
  trigger,
  title,
  description,
  confirmLabel,
  onConfirm,
}: Trigger & {
  title: string;
  description: string;
  confirmLabel: string;
  onConfirm: () => void;
}) {
  return (
    <AlertDialog.Root>
      <AlertDialog.Trigger asChild>{trigger}</AlertDialog.Trigger>
      <AlertDialog.Portal>
        <AlertDialog.Overlay className="scrim" />
        <AlertDialog.Content className="dialog">
          <AlertDialog.Title className="type-card">{title}</AlertDialog.Title>
          <AlertDialog.Description className="my-4">{description}</AlertDialog.Description>
          <div className="flex justify-end gap-2">
            <AlertDialog.Cancel asChild>
              <Button variant="secondary">Cancel</Button>
            </AlertDialog.Cancel>
            <AlertDialog.Action asChild>
              <Button variant="destructive" onClick={onConfirm}>
                {confirmLabel}
              </Button>
            </AlertDialog.Action>
          </div>
        </AlertDialog.Content>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  );
}
export type PaletteItem = Item & {
  group?: string;
  icon?: ReactNode;
  hint?: ReactNode;
  keywords?: string[];
};
type PaletteProps = Pick<PanelProps, "trigger" | "onCloseAutoFocus" | "className"> & {
  open: boolean;
  onOpenChange: (value: boolean) => void;
  items: PaletteItem[];
  title?: string;
  description?: string;
  label?: string;
  placeholder?: string;
  empty?: string;
};
export function CommandPalette({
  open,
  onOpenChange,
  items,
  title = "Find a component",
  description = "Search by section or component name.",
  label = "Design system sections",
  placeholder = "Search components…",
  empty = "No matching components.",
  ...panel
}: PaletteProps) {
  const groups = Array.from(new Set(items.map((item) => item.group)));
  return (
    <Dialog
      title={title}
      description={description}
      open={open}
      onOpenChange={onOpenChange}
      {...panel}
    >
      <Command label={label}>
        <div className="flex items-center gap-2 border-b border-border pb-3">
          <Search size={16} />
          <Command.Input autoFocus placeholder={placeholder} className="min-w-0 flex-1" />
        </div>
        <Command.List className="menu-list max-h-72 overflow-auto pt-2">
          <Command.Empty>{empty}</Command.Empty>
          {groups.map((group) => (
            <Command.Group key={group ?? "default"} heading={group}>
              {items
                .filter((item) => item.group === group)
                .map(({ label, icon, hint, keywords, action }) => (
                  <Command.Item
                    key={label}
                    value={label}
                    keywords={keywords}
                    onSelect={() => {
                      onOpenChange(false);
                      requestAnimationFrame(action);
                    }}
                  >
                    {icon}
                    {label}
                    {hint}
                  </Command.Item>
                ))}
            </Command.Group>
          ))}
        </Command.List>
      </Command>
    </Dialog>
  );
}
export function Toast({ message }: { message: string }) {
  const [open, setOpen] = useState(true);
  return (
    <Message.Provider duration={3500}>
      <Message.Root open={open} onOpenChange={setOpen} className="toast floating">
        <Message.Title>{message}</Message.Title>
        <Message.Close asChild>
          <Button iconOnly variant="ghost" aria-label="Dismiss">
            <X size={16} />
          </Button>
        </Message.Close>
      </Message.Root>
      <Message.Viewport className="toast-port" />
    </Message.Provider>
  );
}
