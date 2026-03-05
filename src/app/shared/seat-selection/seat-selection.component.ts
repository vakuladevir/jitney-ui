import { Component, EventEmitter, Input, OnChanges, Output, SimpleChanges } from '@angular/core';

interface SeatItem {
  seatNo: string;
  code: string;
  status: 'available' | 'booked' | 'selected' | 'driver' | 'empty';
  type?: string;       // e.g., 'ms','lws','rws','rwlo','rwu','e','rwd'
  typeLabel?: string;  // human-friendly label
  category?: string;   // 'seater', 'sleeper-lower', 'sleeper-upper', 'semi-sleeper', 'special'
  row: number;         // row index for grid layout
  col: number;         // column index
  section?: string;    // 'I-1' (lower) or 'I-2' (upper) for sleepers
}

@Component({
  selector: 'app-seat-selection',
  templateUrl: './seat-selection.component.html',
  styleUrls: ['./seat-selection.component.scss']
})
export class SeatSelectionComponent implements OnChanges {
  maxRow = 0;  // track max row for grid height

  private mapSeatCode(code?: string): string {
    if (!code) return '';
    const c = String(code || '').trim().toUpperCase();
    const map: Record<string, string> = {
      // Driver/Empty (Special)
      'RWD': 'Driver (Right)',
      'LWD': 'Driver (Left)',
      'E': 'Empty',
      // Seaters
      'MS': 'Middle Seater',
      'LWS': 'Left Window Seater',
      'RWS': 'Right Window Seater',
      // Sleeper Lower
      'RWLO': 'Right Window Lower',
      'RMLO': 'Right Middle Lower',
      'LWLO': 'Left Window Lower',
      'LMLO': 'Left Middle Lower',
      // Sleeper Upper
      'RWU': 'Right Window Upper',
      'RMU': 'Right Middle Upper',
      'LWU': 'Left Window Upper',
      'LMU': 'Left Middle Upper',
      // Semi Sleeper
      'RWSS': 'Right Window Semi Sleeper',
      'RMSS': 'Right Middle Semi Sleeper',
      'LWSS': 'Left Window Semi Sleeper',
      'LMSS': 'Left Middle Semi Sleeper'
    };
    return map[c] || c;
  }

  private getSeatCategory(code: string): string {
    const c = code.toUpperCase();
    if (c === 'RWD' || c === 'LWD' || c === 'E') return 'special';
    if (c.includes('LO')) return 'sleeper-lower';
    if (c.endsWith('U') && (c.includes('W') || c.includes('M'))) return 'sleeper-upper';
    if (c.endsWith('SS')) return 'semi-sleeper';
    return 'seater';
  }

  private isSelectableSeat(code: string): boolean {
    const c = code.toUpperCase();
    return c !== 'RWD' && c !== 'LWD' && c !== 'E';
  }
  @Input() seatingImageUrl?: string;
  @Input() seatingInfo?: string; // format: "1-SW,2-SW,3-SW,..."
  @Input() bookedSeats: string[] = []; // seats already booked
  @Input() maxSelectable = 1;
  // allow parent to pass previously selected seats (e.g., restored from service)
  @Input() initialSelectedSeats: string[] = [];

  @Output() selectedSeatsChange = new EventEmitter<string[]>();

  seats: SeatItem[] = [];
  selectedSeats: string[] = [];
  sections: string[] = []; // Track unique sections (I-1, I-2, etc.)

  ngOnChanges(changes: SimpleChanges) {
    // Normalize initialSelectedSeats (ensure strings, unique, capped by maxSelectable)
    if ('initialSelectedSeats' in changes && Array.isArray(this.initialSelectedSeats)) {
      const normalized = this.initialSelectedSeats
        .map(s => String(s).trim())
        .filter(s => s)
        .reduce((acc: string[], cur) => acc.includes(cur) ? acc : acc.concat(cur), []);
      this.selectedSeats = normalized.slice(0, this.maxSelectable);
    }

    if ('seatingInfo' in changes || 'bookedSeats' in changes || 'initialSelectedSeats' in changes) {
      this.parseSeatingInfo();
    }
  }

  private parseSeatingInfo() {
    this.seats = [];
    this.maxRow = 0;
    this.sections = [];

    if (!this.seatingInfo) {
      this.selectedSeats = Array.from(new Set(this.selectedSeats)).slice(0, this.maxSelectable);
      this.selectedSeatsChange.emit(this.selectedSeats.slice());
      return;
    }

    console.log('🪑 Parsing seatingInfo:', this.seatingInfo);

    const availableSeatNos: string[] = [];

    // Check if new format (contains semicolons and ROW markers) or old format (just comma-separated)
    const isNewFormat = this.seatingInfo.includes(';') || /ROW\d+/i.test(this.seatingInfo);

    console.log('🆕 Format detection - isNewFormat:', isNewFormat);

    if (!isNewFormat) {
      // Old format: "1-SW,2-SW,3-SW,..." - auto-layout in grid
      this.parseOldFormat(availableSeatNos);
      return;
    }

    // Parse new format: I-1;ROW1-RWD-0, MS-1, LWS-2;ROW2-RWS-3, MS-4, E;...
    let currentSection = '';
    let currentRow = 0;
    
    const sections = this.seatingInfo.split(';').map(s => s.trim()).filter(Boolean);
    
    sections.forEach(section => {
      // Check if this is a section marker (I-1, I-2)
      if (section.match(/^I-\d+$/)) {
        currentSection = section;
        if (!this.sections.includes(currentSection)) {
          this.sections.push(currentSection);
        }
        currentRow = 0; // reset row counter for new section
        return;
      }

      // Check if this section starts with ROWn- (row marker with seats)
      const rowMatch = section.match(/^ROW(\d+)-(.+)$/i);
      if (rowMatch) {
        currentRow = parseInt(rowMatch[1], 10) - 1; // Subtract 1 so ROW1 becomes row 0
        // Parse the rest as comma-separated seats
        const seatsStr = rowMatch[2];
        const seats = seatsStr.split(',').map(s => s.trim()).filter(Boolean);
        const totalSeatsInRow = seats.length;
        
        seats.forEach((seatEntry, colIndex) => {
          this.parseSeatEntry(seatEntry, currentRow, colIndex, currentSection, availableSeatNos, totalSeatsInRow);
        });
        return;
      }

      // Otherwise, parse as comma-separated seats without explicit row marker
      const seats = section.split(',').map(s => s.trim()).filter(Boolean);
      const totalSeatsInRow = seats.length;
      seats.forEach((seatEntry, colIndex) => {
        this.parseSeatEntry(seatEntry, currentRow, colIndex, currentSection, availableSeatNos, totalSeatsInRow);
      });
    });

    // Validate and clean selected seats
    this.selectedSeats = Array.from(new Set(this.selectedSeats))
      .filter(s => availableSeatNos.includes(s) && !this.bookedSeats.includes(s))
      .slice(0, this.maxSelectable);

    this.selectedSeatsChange.emit(this.selectedSeats.slice());
  }

  private parseSeatEntry(seatEntry: string, currentRow: number, colIndex: number, currentSection: string, availableSeatNos: string[], totalSeatsInRow: number = 4) {
    // Format: CODE-NUMBER or just CODE (for E, RWD with seat number)
    const parts = seatEntry.split('-');
    let code = '';
    let seatNo = '';

    if (parts.length === 2) {
      code = parts[0].trim();
      seatNo = parts[1].trim();
    } else if (parts.length === 1) {
      code = parts[0].trim();
      seatNo = ''; // empty or driver with no number
    } else {
      return; // skip malformed entries
    }

    const typeKey = code.toLowerCase();
    const typeLabel = this.mapSeatCode(code);
    const category = this.getSeatCategory(code);
    const isSelectable = this.isSelectableSeat(code);

    // Determine column - reverse the order to display from right to left
    // Then map to the 5-column grid [0, 1, 2(aisle), 3, 4]
    const reversedColIndex = totalSeatsInRow - 1 - colIndex;
    
    // Map logical columns (0,1,2,3) to grid columns (0,1,3,4) - skip aisle at column 2
    const columnMap = [0, 1, 3, 4];
    const col = columnMap[reversedColIndex] ?? reversedColIndex;

    this.maxRow = Math.max(this.maxRow, currentRow);

    // Determine status
    let status: 'available' | 'booked' | 'selected' | 'driver' | 'empty' = 'available';
    const codeUpper = code.toUpperCase();

    if (codeUpper === 'RWD' || codeUpper === 'LWD') {
      status = 'driver';
    } else if (codeUpper === 'E') {
      status = 'empty';
    } else if (this.bookedSeats.includes(seatNo)) {
      status = 'booked';
      this.selectedSeats = this.selectedSeats.filter(s => s !== seatNo);
    } else if (this.selectedSeats.includes(seatNo)) {
      status = 'selected';
    }

    if (isSelectable && seatNo) {
      availableSeatNos.push(seatNo);
    }

    this.seats.push({
      seatNo: seatNo || '',
      code,
      status,
      type: typeKey,
      typeLabel,
      category,
      row: currentRow,
      col,
      section: currentSection
    });
  }

  private parseOldFormat(availableSeatNos: string[]) {
    // Old format: "1-SW,2-SW,3-SW,..." - parse and auto-layout
    const parts = this.seatingInfo!.split(',').map(s => s.trim()).filter(Boolean);
    
    console.log('📦 Old format - parts:', parts);
    
    let currentRow = 0;
    let seatsInRow = 0;
    const seatsPerRow = 4; // layout 4 seats per row by default

    parts.forEach((p, index) => {
      const [num, code] = p.split('-');
      const seatNo = (num || '').trim();
      const c = (code || '').trim();

      console.log(`Seat ${index}: "${p}" -> seatNo="${seatNo}", code="${c}"`);

      if (!c || !seatNo) {
        console.warn(`⚠️ Skipping invalid seat: "${p}"`);
        return;
      }

      const typeKey = c.toLowerCase();
      const typeLabel = this.mapSeatCode(c);
      const category = this.getSeatCategory(c);
      const isSelectable = this.isSelectableSeat(c);

      // Auto-layout: 4 seats per row
      if (seatsInRow >= seatsPerRow) {
        currentRow++;
        seatsInRow = 0;
      }

      const col = seatsInRow;
      seatsInRow++;

      this.maxRow = Math.max(this.maxRow, currentRow);

      // Determine status
      let status: 'available' | 'booked' | 'selected' | 'driver' | 'empty' = 'available';
      const codeUpper = c.toUpperCase();

      if (codeUpper === 'RWD') {
        status = 'driver';
      } else if (codeUpper === 'E') {
        status = 'empty';
      } else if (this.bookedSeats.includes(seatNo)) {
        status = 'booked';
        this.selectedSeats = this.selectedSeats.filter(s => s !== seatNo);
      } else if (this.selectedSeats.includes(seatNo)) {
        status = 'selected';
      }

      if (isSelectable && seatNo) {
        availableSeatNos.push(seatNo);
      }

      this.seats.push({
        seatNo: seatNo || '',
        code: c,
        status,
        type: typeKey,
        typeLabel,
        category,
        row: currentRow,
        col,
        section: ''
      });
    });

    console.log(`✅ Old format parsed - Total seats: ${this.seats.length}, Max row: ${this.maxRow}`);
    console.log('Seats array:', this.seats);

    // Validate and clean selected seats
    this.selectedSeats = Array.from(new Set(this.selectedSeats))
      .filter(s => availableSeatNos.includes(s) && !this.bookedSeats.includes(s))
      .slice(0, this.maxSelectable);

    this.selectedSeatsChange.emit(this.selectedSeats.slice());
  }

  toggleSeat(seat: SeatItem) {
    // Prevent interaction with driver, empty, or booked seats
    if (seat.status === 'booked' || seat.status === 'driver' || seat.status === 'empty') return;
    if (!seat.seatNo) return; // no seat number means not selectable

    const exists = this.selectedSeats.includes(seat.seatNo);
    if (exists) {
      this.selectedSeats = this.selectedSeats.filter(s => s !== seat.seatNo);
      seat.status = 'available';
    } else {
      if (this.selectedSeats.length >= this.maxSelectable) return; // cannot select more
      this.selectedSeats.push(seat.seatNo);
      seat.status = 'selected';
    }

    this.selectedSeatsChange.emit(this.selectedSeats.slice());
  }


  getSectionLabel(section: string): string {
    if (section === 'I-1') return 'Lower Berths';
    if (section === 'I-2') return 'Upper Berths';
    return section || 'Seats';
  }

  getSeatsBySection(section: string): SeatItem[] {
    return this.seats.filter(s => s.section === section);
  }
  isSelected(seat: SeatItem) {
    return this.selectedSeats.includes(seat.seatNo);
  }
}