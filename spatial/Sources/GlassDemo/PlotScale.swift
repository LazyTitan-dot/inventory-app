/// A value and its touch target use the same position, including the two end days.
struct PlotScale {
    let count: Int
    let step: Double
    let start: Double
    init(width: Double, count: Int, columns: Bool) {
        self.count = count
        let w = max(1.0,width - (columns ? 8 : 36))
        step = w / Double(max(1, columns ? count : count - 1))
        start = count == 1 ? width/2 : (columns ? 4 + step / 2 : 16)
    }
    init(flatWidth width: Double, count: Int) {
        self.count = count
        start = count == 1 ? width/2 : 10
        step = max(1, width - 20) / Double(max(1, count - 1))
    }

    /// Align a floating label to its point and keep both end dates on screen.
    func captionOffset(day: Int, width: Double, labelWidth: Double) -> Double {
        min(max(0, width - labelWidth), max(0, x(day) - labelWidth / 2))
    }
    func x(_ day: Int) -> Double { start + step * Double(day) }
    func nearest(_ x: Double) -> Int {
        let raw = ((x - start) / step).rounded()
        return Int(min(Double(count - 1), max(0,raw)))
    }
}
