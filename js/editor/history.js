// Snapshot-based undo/redo of graph data.
export class History {
  constructor(limit = 100) { this.limit = limit; this.reset(''); }
  reset(snapshot) { this.past = []; this.future = []; this.present = snapshot; }
  push(snapshot) {
    if (snapshot === this.present) return false;
    this.past.push(this.present);
    if (this.past.length > this.limit) this.past.shift();
    this.present = snapshot;
    this.future = [];
    return true;
  }
  undo() {
    if (!this.past.length) return null;
    this.future.push(this.present);
    return (this.present = this.past.pop());
  }
  redo() {
    if (!this.future.length) return null;
    this.past.push(this.present);
    return (this.present = this.future.pop());
  }
}
