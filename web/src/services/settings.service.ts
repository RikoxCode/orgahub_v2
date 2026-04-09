class SettingsService {
    private static instance: SettingsService;

    private constructor() {
        // Private constructor to prevent instantiation
    }

    public static getInstance(): SettingsService {
        if (!SettingsService.instance) {
            SettingsService.instance = new SettingsService();
        }
        return SettingsService.instance;
    }

    public getSiteTitle(): string {
        return 'Default Site Title';
    }
}

export default SettingsService.getInstance();