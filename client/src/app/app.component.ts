import { Component, OnInit, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { NavbarComponent } from './shared/navbar.component';
import { ToastComponent } from './shared/toast.component';
import { ThemeService } from './services/theme.service';
import { RealtimeService } from './services/realtime.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, NavbarComponent, ToastComponent],
  templateUrl: './app.component.html',
  styleUrl: './app.component.css'
})
export class AppComponent implements OnInit {
  // Injecting the service applies the persisted theme at startup.
  private readonly theme = inject(ThemeService);
  private readonly realtime = inject(RealtimeService);

  ngOnInit(): void {
    // Open the SignalR connection for the whole app lifetime.
    this.realtime.start();
  }
}
