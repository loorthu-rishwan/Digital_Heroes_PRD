/**
 * Digital Heroes Fabric.js Canvas History Manager
 * Tracks undo/redo states as JSON snapshots with debouncing.
 */

export class CanvasHistoryManager {
  private history: string[] = [];
  private currentIndex: number = -1;
  private maxStates: number = 30;
  private isProcessing: boolean = false;
  private debounceTimer: ReturnType<typeof setTimeout> | null = null;
  private onStateChangeCallback?: (canUndo: boolean, canRedo: boolean) => void;

  constructor(maxStates: number = 30, onStateChange?: (canUndo: boolean, canRedo: boolean) => void) {
    this.maxStates = maxStates;
    this.onStateChangeCallback = onStateChange;
  }

  /**
   * Pushes a new state to the history stack.
   * If debounced, cancels any pending push within debounceMs.
   */
  public pushState(jsonString: string, immediate: boolean = false, debounceMs: number = 300): void {
    if (this.isProcessing) return;

    const record = () => {
      // If we made changes after an undo, prune any forward redo states
      if (this.currentIndex < this.history.length - 1) {
        this.history = this.history.slice(0, this.currentIndex + 1);
      }

      // Avoid pushing identical consecutive states
      if (this.history.length > 0 && this.history[this.history.length - 1] === jsonString) {
        return;
      }

      this.history.push(jsonString);

      // Enforce max history limit
      if (this.history.length > this.maxStates) {
        this.history.shift();
      } else {
        this.currentIndex++;
      }

      this.notify();
    };

    if (immediate) {
      if (this.debounceTimer) clearTimeout(this.debounceTimer);
      record();
    } else {
      if (this.debounceTimer) clearTimeout(this.debounceTimer);
      this.debounceTimer = setTimeout(record, debounceMs);
    }
  }

  public canUndo(): boolean {
    return this.currentIndex > 0;
  }

  public canRedo(): boolean {
    return this.currentIndex < this.history.length - 1;
  }

  public undo(): string | null {
    if (!this.canUndo()) return null;
    this.currentIndex--;
    this.notify();
    return this.history[this.currentIndex];
  }

  public redo(): string | null {
    if (!this.canRedo()) return null;
    this.currentIndex++;
    this.notify();
    return this.history[this.currentIndex];
  }

  public getCurrentState(): string | null {
    if (this.currentIndex >= 0 && this.currentIndex < this.history.length) {
      return this.history[this.currentIndex];
    }
    return null;
  }

  public setProcessing(processing: boolean): void {
    this.isProcessing = processing;
  }

  public clear(): void {
    if (this.debounceTimer) clearTimeout(this.debounceTimer);
    this.history = [];
    this.currentIndex = -1;
    this.notify();
  }

  private notify(): void {
    if (this.onStateChangeCallback) {
      this.onStateChangeCallback(this.canUndo(), this.canRedo());
    }
  }
}
