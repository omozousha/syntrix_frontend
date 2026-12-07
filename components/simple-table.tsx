"use client";

import { useMemo, useState, type ReactNode } from "react";
import { ChevronDown, ChevronUp, ChevronsUpDown, SlidersHorizontal } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ContextMenu, ContextMenuContent, ContextMenuTrigger } from "@/components/ui/context-menu";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useTranslate } from "@/lib/use-locale";

type CellValue = string | number | ReactNode;

type TableRowData = {
  __originalIndex: number;
  __cells: CellValue[];
};

type SortState = {
  columnId: string;
  desc: boolean;
} | null;

export function SimpleTable({
  headers,
  rows,
  rowContextMenu,
  selectedRowIndices,
  onRowClick,
  onRowDoubleClick,
  enableSorting = true,
  disableSortColumns = [],
  enableColumnVisibility = false,
  tableLabel,
  columnVisibilityLabel,
  columnVisibilityLabels,
  defaultColumnVisibility,
  emptyMessage,
}: {
  headers: ReactNode[];
  rows: CellValue[][];
  rowContextMenu?: (rowIndex: number) => ReactNode;
  selectedRowIndices?: Set<number>;
  onRowClick?: (rowIndex: number) => void;
  onRowDoubleClick?: (rowIndex: number) => void;
  enableSorting?: boolean;
  disableSortColumns?: number[];
  enableColumnVisibility?: boolean;
  tableLabel?: string;
  columnVisibilityLabel?: string;
  columnVisibilityLabels?: string[];
  defaultColumnVisibility?: Record<string, boolean>;
  emptyMessage?: string;
}) {
  const { t } = useTranslate();
  const resolvedTableLabel = tableLabel ?? t("simpleTable.defaultTableLabel");
  const resolvedColumnVisibilityLabel = columnVisibilityLabel ?? t("simpleTable.defaultColumnsLabel");
  const resolvedEmptyMessage = emptyMessage ?? t("simpleTable.defaultEmptyMessage");
  const columnFallbackPrefix = t("simpleTable.columnFallbackPrefix");
  const [sorting, setSorting] = useState<SortState>(null);
  const [columnVisibility, setColumnVisibility] = useState<Record<string, boolean>>(() => {
    if (defaultColumnVisibility) return defaultColumnVisibility;
    const initial: Record<string, boolean> = {};
    headers.forEach((_, index) => {
      initial[`col_${index}`] = true;
    });
    return initial;
  });

  const data = useMemo<TableRowData[]>(
    () =>
      rows.map((row, index) => ({
        __originalIndex: index,
        __cells: row,
      })),
    [rows],
  );

  const visibleColumnIndices = useMemo(
    () => headers.map((_, index) => index).filter((index) => columnVisibility[`col_${index}`] !== false),
    [headers, columnVisibility],
  );

  const sortedData = useMemo(() => {
    if (!sorting) return data;

    const columnIndex = Number(sorting.columnId.replace(/^col_/, ""));
    if (!Number.isInteger(columnIndex)) return data;

    return [...data].sort((a, b) => {
      const left = getComparableValue(a.__cells[columnIndex]);
      const right = getComparableValue(b.__cells[columnIndex]);
      if (left < right) return sorting.desc ? 1 : -1;
      if (left > right) return sorting.desc ? -1 : 1;
      return 0;
    });
  }, [data, sorting]);

  function toggleSort(columnIndex: number) {
    const columnId = `col_${columnIndex}`;
    setSorting((current) => {
      if (!current || current.columnId !== columnId) return { columnId, desc: false };
      if (!current.desc) return { columnId, desc: true };
      return null;
    });
  }

  return (
    <div className="space-y-3">
      {enableColumnVisibility ? (
        <div className="flex justify-end">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button type="button" variant="outline" size="sm" className="rounded-full gap-2 transition-[color,background-color,border-color,box-shadow,transform] duration-200 focus-visible:ring-2 focus-visible:ring-ring/50 active:translate-y-px motion-reduce:transform-none">
                <SlidersHorizontal className="size-4" />
                {resolvedColumnVisibilityLabel}
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-52">
              <DropdownMenuLabel>{resolvedTableLabel}</DropdownMenuLabel>
              <DropdownMenuSeparator />
              {headers.map((header, index) => {
                const columnId = `col_${index}`;
                return (
                  <DropdownMenuCheckboxItem
                    key={columnId}
                    checked={columnVisibility[columnId] !== false}
                    onCheckedChange={(value) =>
                      setColumnVisibility((current) => ({
                        ...current,
                        [columnId]: !!value,
                      }))
                    }
                  >
                    {getHeaderLabel(header, columnId, columnVisibilityLabels, columnFallbackPrefix)}
                  </DropdownMenuCheckboxItem>
                );
              })}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      ) : null}

      <div className="rounded-[2rem] border border-border/40 bg-muted/10 p-2 shadow-xs dark:bg-white/[0.02]">
        <div className="rounded-[calc(2rem-0.5rem)] border border-border/60 bg-card shadow-xs overflow-x-auto">
          <Table className="min-w-max w-full">
            <TableHeader className="sticky top-0 z-10 bg-muted/80">
              <TableRow>
                {visibleColumnIndices.map((columnIndex) => {
                  const columnId = `col_${columnIndex}`;
                  const canSort = enableSorting && !disableSortColumns.includes(columnIndex);
                  const sorted = sorting?.columnId === columnId ? (sorting.desc ? "desc" : "asc") : false;
                    return (
                      <TableHead key={columnId} className="h-10 px-4 text-xs font-medium font-medium text-muted-foreground">
                        {canSort ? (
                          <button
                            type="button"
                            className="inline-flex items-center gap-1 rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring/45 hover:text-foreground"
                            onClick={() => toggleSort(columnIndex)}
                          >
                            <span className="whitespace-nowrap">{headers[columnIndex]}</span>
                            {sorted === "asc" ? (
                              <ChevronUp className="size-3.5" />
                            ) : sorted === "desc" ? (
                              <ChevronDown className="size-3.5" />
                            ) : (
                              <ChevronsUpDown className="size-3.5 opacity-60" />
                            )}
                          </button>
                        ) : (
                          <div className="inline-flex items-center gap-1">
                            <span className="whitespace-nowrap">{headers[columnIndex]}</span>
                          </div>
                        )}
                      </TableHead>
                    );
                  })}
              </TableRow>
            </TableHeader>
            <TableBody>
              {sortedData.length ? (
                sortedData.map((row) => {
                  const originalIndex = row.__originalIndex;
                  const rowCells = visibleColumnIndices.map((columnIndex) => (
                    <TableCell key={`row-${originalIndex}-col-${columnIndex}`} className="max-w-[320px] break-words px-4 py-2 align-middle text-sm">
                      {row.__cells[columnIndex] ?? null}
                    </TableCell>
                  ));

                  if (rowContextMenu) {
                    return (
                      <ContextMenu key={originalIndex}>
                        <ContextMenuTrigger asChild>
                          <TableRow
                            data-state={selectedRowIndices?.has(originalIndex) ? "selected" : undefined}
                            className="cursor-context-menu transition-colors hover:bg-muted/40 data-[state=selected]:bg-muted"
                            onClick={() => onRowClick?.(originalIndex)}
                            onDoubleClick={() => onRowDoubleClick?.(originalIndex)}
                          >
                            {rowCells}
                          </TableRow>
                        </ContextMenuTrigger>
                        <ContextMenuContent>{rowContextMenu(originalIndex)}</ContextMenuContent>
                      </ContextMenu>
                    );
                  }

                  return (
                    <TableRow
                      key={originalIndex}
                      data-state={selectedRowIndices?.has(originalIndex) ? "selected" : undefined}
                      className="transition-colors hover:bg-muted/40 data-[state=selected]:bg-muted"
                      onClick={() => onRowClick?.(originalIndex)}
                      onDoubleClick={() => onRowDoubleClick?.(originalIndex)}
                    >
                      {rowCells}
                    </TableRow>
                  );
                })
              ) : (
                <TableRow>
                  <TableCell className="px-4 py-10 text-center text-sm text-muted-foreground" colSpan={Math.max(visibleColumnIndices.length, 1)}>
                    {resolvedEmptyMessage}
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      </div>
    </div>
  );
}

function getComparableValue(cell: CellValue | undefined) {
  if (typeof cell === "number") return cell;
  if (typeof cell === "string") return cell.toLowerCase();
  if (cell == null) return "";
  return extractText(cell).toLowerCase();
}

function extractText(node: ReactNode): string {
  if (node == null || typeof node === "boolean") return "";
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(extractText).join(" ");
  if (typeof node === "object" && "props" in node) {
    const element = node as { props?: { children?: ReactNode } };
    return extractText(element.props?.children);
  }
  return "";
}

function getHeaderLabel(
  header: unknown,
  fallbackId: string,
  columnVisibilityLabels?: string[],
  columnFallbackPrefix = "Column ",
) {
  const columnIndex = Number(fallbackId.replace(/^col_/, ""));
  if (Number.isInteger(columnIndex) && columnVisibilityLabels?.[columnIndex]) return columnVisibilityLabels[columnIndex];
  if (typeof header === "string" && header.trim()) return header;
  if (typeof header === "number") return String(header);
  const fromNode = extractText(header as ReactNode).trim();
  if (fromNode) return fromNode;
  return fallbackId.replace(/^col_/, columnFallbackPrefix);
}
