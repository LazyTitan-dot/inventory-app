// Reserve the logo, section captions and account first, then distribute the
// remaining space. No menu item is inside an independently scrolling region.
struct SidebarFit {
    let full: Bool
    let grouped: Bool
    let logoWidth: Double
    let footer: Bool
    let padding: Double
    let gap: Double
    let step: Double
    let capacity: Int
    let panelHeight: Double

    init(_ height: Double, icons: Bool, total: Int) {
        let safe = max(260, height)
        full = safe >= 542
        grouped = !icons && safe >= 699
        footer = !icons && safe >= 794
        capacity = full ? total : (safe >= 403 ? 8 : 5)
        padding = safe >= 625 ? 12 : 8
        gap = safe >= 724 ? 4 : (safe >= 620 ? 2 : 1)
        logoWidth = safe < 330 ? 0 : (icons ? 42 : (safe >= 720 ? 180 : (safe >= 620 ? 153 : 126)))
        let logo = logoWidth > 0 ? (icons ? logoWidth : logoWidth/3) + 9 : 0
        let captions = grouped ? 52.0 : 0
        let account = footer ? 63.0 : 0
        let fixed = padding*2 + logo + captions + account
        let room = safe - (safe >= 704 ? 48.0 : 28.0) - fixed
        step = min(icons ? 52 : 53, (room / Double(capacity)).rounded(.down))
        panelHeight = fixed + step * Double(capacity)
    }
    var row: Double { step - gap }
}
