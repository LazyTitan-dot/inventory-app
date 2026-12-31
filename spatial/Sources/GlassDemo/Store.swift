import CPanel

// The host has already applied the business rules and access controls. This
// immutable snapshot exists only in the app's memory. No session keys cross.
private func field(_ key: Int) -> String {
    let size = panel_read(Int32(key),nil,0)
    guard size > 0, size <= 65536 else { return "" }
    var result = [UInt8](repeating:0,count:Int(size))
    let copied = result.withUnsafeMutableBufferPointer { buf in
        panel_read(Int32(key),buf.baseAddress,size)
    }
    return copied == size ? String(decoding: result, as: UTF8.self) : ""
}
private func number(_ index: Int) -> Int { Int(field(index)) ?? 0 }
private func decimal(_ index: Int, _ money: Bool) -> Double {
    Double(Int64(field(index)) ?? 0) / (money ? 100.0 : 1.0)
}

func openItem(_ action: Int) { panel_action(Int32(action)) }
struct Ticket {
    let title: String, note: String, value: String
    let action: Int
}
private func tickets(_ offset: inout Int) -> [Ticket] {
    let count = max(0,min(10000,number(offset)))
    offset += 1
    var rows: [Ticket] = []
    for _ in 0..<count {
        rows.append(Ticket(title:field(offset), note:field(offset+1), value:field(offset+2), action:number(offset+3)))
        offset += 4
    }
    return rows
}
struct Series {
    var amounts: [Double] = []
    var dates: [String] = []
    var weekdays: [String] = []
    let total: Double
    let previous: Double?
    init(_ i: Int) {
        let base = 30 + 100*i
        let money = i%3 == 0
        total = decimal(base+1,money)
        previous = field(base+2).isEmpty ? nil : decimal(base+2,money)
        for n in 0..<max(1,min(30,number(base))) {
            let j = base + 3 + 3*n
            amounts.append(decimal(j,money))
            dates.append(field(j+1))
            weekdays.append(field(j+2))
        }
    }
}
struct Store {
    static let current = Store()
    let dark = number(1) == 1
    let date = field(2), shortDate = field(3)
    let units = number(4), saleCount = number(5), variantCount = number(6)
    let purchaseCount = number(7), deliveryCount = number(8)
    let showCosts = number(9) == 1, hasPendingCosts = number(10) == 1
    let value = decimal(11,true), profit = decimal(12,true), revenue = decimal(13,true)
    let stockCounts = [number(14),number(15),number(16)]
    let canSell = number(17) == 1, canBuy = number(18) == 1
    let canManage = number(19) == 1, canAudit = number(20) == 1
    let tasks: [Ticket], sales: [Ticket], activity: [Ticket]
    let records: [Series]
    init() {
        var start = 630
        tasks = tickets(&start)
        sales = tickets(&start)
        activity = tickets(&start)
        records = (0..<6).map { Series($0) }
    }
    var priorities: Int { tasks.count }
    var restock: Int { stockCounts[1] + stockCounts[2] }
    var soldToday: Double { records[0].amounts.last ?? 0 }
    func record(_ section: Department, days:Int) -> Series {
        records[section.rawValue + (days==7 ? 0 : 3)]
    }
    func series(_ section: Department, days:Int) -> [Double] { record(section,days:days).amounts }
    func total(_ section: Department, days:Int) -> Double { record(section,days:days).total }
    func change(_ section: Department, days:Int) -> Double {
        let metric = record(section,days:days)
        guard let base = metric.previous, base > 0 else { return 0 }
        return 100 * (metric.total - base) / base
    }
    static func money(_ n: Double) -> String {
        let cents = Int64((abs(n)*100).rounded())
        var whole = cents/100
        let rest = cents%100
        var suffix = rest == 0 ? "" : (rest<10 ? ".0" : ".") + String(rest)
        while whole >= 1000 {
            let group = whole%1000
            suffix = "," + (group<10 ? "00" : group<100 ? "0" : "") + String(group) + suffix
            whole /= 1000
        }
        return (n < 0 ? "−RD$ " : "RD$ ") + String(whole) + suffix
    }
}
