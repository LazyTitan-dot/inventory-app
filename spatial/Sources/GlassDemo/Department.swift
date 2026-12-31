enum Department: Int, CaseIterable, Identifiable {
    case sales, stock, deliveries
    var id: Int { rawValue }
    var title: String {
        switch self {
        case .sales: return "Ventas"
        case .stock: return "Inventario"
        case .deliveries: return "Entregas"
        }
    }
    var symbol: String {
        switch self {
        case .sales: return "chart.line.uptrend.xyaxis"
        case .stock: return "shippingbox"
        case .deliveries: return "truck.box"
        }
    }
}
