// Base URL of the OrderFlow API.
// Dev points to the local backend; production points to the deployed API.
// The value is selected per build via src/environments (see angular.json).
import { environment } from '../../environments/environment';

export const API_BASE_URL = environment.apiBaseUrl;
