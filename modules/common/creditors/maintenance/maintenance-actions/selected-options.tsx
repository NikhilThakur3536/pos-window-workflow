"use client"

import type React from "react"

import { Button } from "@/components/ui/button"
import { Plus, Edit, Trash2, Download, Users, Grid3X3, ArrowUpDown } from "lucide-react"
import { cn } from "@/lib/utils"
import { memo, useMemo } from "react"

interface ActionButton {
  icon: React.ComponentType<{ className?: string }>
  label: string
  onClick?: () => void
  variant?: "default" | "destructive"
}

interface StickyActionBarProps {
  hasSelectedRows: boolean
  selectedCount: number
  onEdit?: () => void
  onDelete?: () => void
  onExport?: () => void
  onAdvancedSort?: () => void
  onGridEdit?: () => void
  className?: string
}

const ActionButtonComponent = memo(({ icon: Icon, label, onClick, variant = "default" }: ActionButton) => (
  <Button
    onClick={onClick}
    variant="outline"
    className={cn(
      "flex flex-col items-center gap-1 h-16 w-20 bg-transparent transition-colors",
      variant === "destructive" && "text-red-600 hover:text-red-700 hover:bg-red-50",
    )}
    size="sm"
    aria-label={label}
  >
    <Icon className="h-5 w-5" />
    <span className="text-xs">{label}</span>
  </Button>
))

ActionButtonComponent.displayName = "ActionButton"

export const StickyActionBar = memo(
  ({
    hasSelectedRows,
    selectedCount,
    onEdit,
    onDelete,
    onExport,
    onAdvancedSort,
    onGridEdit,
    className,
  }: StickyActionBarProps) => {
   
    const actionButtons = useMemo(
      () =>
        [
         
          { key: "edit", button: { icon: Edit, label: "Edit", onClick: onEdit } },
          { key: "export", button: { icon: Download, label: "Export", onClick: onExport } },
          {
            key: "delete",
            button: { icon: Trash2, label: "Delete", onClick: onDelete, variant: "destructive" as const },
          },
          { key: "sort", button: { icon: ArrowUpDown, label: "Advanced Sort", onClick: onAdvancedSort } },
          { key: "gridEdit", button: { icon: Grid3X3, label: "Grid Edit", onClick: onGridEdit } },
        ].filter((item) => item.button.onClick),
      [onEdit, onExport, onDelete, onAdvancedSort, onGridEdit],
    )

    return (
      <div
        className={cn(
          "fixed bottom-0 left-0 right-0 z-50 bg-white border-t border-gray-200 shadow-lg",
          "will-change-transform", 
          className,
        )}
        role="toolbar"
        aria-label="Table actions"
      >
        <div className="flex items-center justify-center gap-2 p-3 max-w-7xl mx-auto overflow-x-auto">
        
         

          {actionButtons.length > 0 && (
            <div
              className={cn(
                "flex items-center gap-2 transition-all duration-300 ease-out will-change-transform",
                hasSelectedRows
                  ? "opacity-100 scale-100 translate-x-0"
                  : "opacity-0 scale-95 translate-x-4 pointer-events-none",
              )}
              aria-hidden={!hasSelectedRows}
            >
             
              {actionButtons.map(({ key, button }) => (
                <ActionButtonComponent key={key} {...button} />
              ))}
            </div>
          )}

          {hasSelectedRows && (
            <div
              className="ml-4 text-sm text-gray-600 font-medium flex-shrink-0 hidden sm:block"
              aria-live="polite"
              aria-label={`${selectedCount} items selected`}
            >
              {selectedCount} selected
            </div>
          )}
        </div>
      </div>
    )
  },
)

StickyActionBar.displayName = "StickyActionBar"
