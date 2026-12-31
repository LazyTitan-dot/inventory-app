import SwiftUIWeb

/// The only moving value is progress. The animation stops when the plot settles.
struct SpatialChart: View {
    let values: [Double]
    let index: Int
    let metric: Department
    let dark: Bool
    let bars: Bool
    let still: Bool
    let inspecting: Bool
    @State private var settled = false

    var body: some View {
        PlotLayer(values: values,index: index,metric: metric,dark: dark,bars: bars,inspecting: inspecting,
                  progress: still || settled ? 1 : 0)
            .onAppear {
                guard !still && !settled else { return }
                withAnimation(.easeInOut(duration: 0.76)) { settled = true }
            }
    }
}

private struct PlotLayer: View, Animatable {
    let values: [Double]
    let index: Int
    let metric: Department
    let dark: Bool
    let bars: Bool
    let inspecting: Bool
    var progress: Double
    nonisolated var animatableData: Double {
        get { progress }
        set { progress = newValue }
    }
    var body: some View {
        Canvas { context, size in
            var artist = PlotPainter(g: context, width: size.width, height: size.height, dark: dark, metric: metric)
            artist.plot(values, index, bars, inspecting, progress)
            context = artist.g
        }
        .font(.system(size: 13, weight: .semibold))
    }
}

private struct PlotPainter {
    var g: GraphicsContext
    let width: Double, height: Double
    let dark: Bool
    let metric: Department
    private func color(_ code: Int) -> Color {
        Color(red: Double((code >> 16) & 255)/255,green: Double((code >> 8) & 255)/255,blue: Double(code & 255)/255)
    }
    private var ice: Color { color([0x93F9FF,0xE5CAFF,0xBDFFE6][metric.rawValue]) }
    private var body: Color { color([0x13D6FA,0xB891FF,0x34E4AE][metric.rawValue]) }
    private var base: Color { color([0x1369CF,0x6442DD,0x067C94][metric.rawValue]) }
    private var core: Color { color([0x123678,0x40248F,0x035465][metric.rawValue]) }
    private var text: Color { dark ? .white : color(0x09244C) }
    private func xy(_ x: Double,_ y: Double) -> CGPoint { CGPoint(x:x,y:y) }
    private func polygon(_ pts: [CGPoint]) -> Path {
        var path = Path()
        path.move(to:pts[0])
        for n in 1..<pts.count { path.addLine(to:pts[n]) }
        path.closeSubpath()
        return path
    }
    private func sheen(_ palette: [Color], _ from: CGPoint,_ to: CGPoint) -> GraphicsContext.Shading {
        .linearGradient(Gradient(colors:palette), startPoint:from, endPoint:to)
    }
    private mutating func line(_ a: CGPoint,_ b: CGPoint,_ c: Color,_ w: Double) {
        var path = Path()
        path.move(to:a); path.addLine(to:b)
        g.stroke(path,with:.color(c),lineWidth:w)
    }
    private mutating func glow(_ p: CGPoint,_ radius: Double,_ tint: Color,_ opacity: Double) {
        let dot = Path(ellipseIn:CGRect(x:p.x-radius,y:p.y-radius,width:2*radius,height:2*radius))
        g.fill(dot,with:.radialGradient(Gradient(colors:[tint.opacity(opacity),tint.opacity(0)]),
                                        center:p,startRadius:0,endRadius:radius))
    }
    private mutating func ground(_ floor: Double,_ top: Double) {
        let plane = polygon([xy(4,floor+4),xy(width-15,floor+4),xy(width-2,floor-9),xy(17,floor-9)])
        g.fill(plane,with:sheen([base.opacity(0.03),body.opacity(0.17)],xy(width/2,floor-10),xy(width/2,floor+4)))
        for i in 0..<4 {
            let y = floor - Double(i)*(floor-top)/3
            line(xy(4,y),xy(width-12,y),text.opacity(i == 0 ? 0.19 : 0.085),0.8)
            line(xy(width-12,y),xy(width-2,y-7),text.opacity(0.12),0.8)
        }
    }

    // Keep cents and the sign in desktop labels. WASM32's native Int can
    // overflow for a perfectly valid sale when the amount is expressed in cents.
    private func annotation(_ value: Double) -> String? {
        let rounded = (abs(value) * 100).rounded()
        guard let cents = UInt64(exactly: rounded) else { return nil }
        var whole = cents / 100
        let part = cents % 100
        var suffix = part == 0 ? "" : (part < 10 ? ".0" : ".") + String(part)
        while whole >= 1000 {
            let n = whole % 1000
            let comma = n < 10 ? ",00" : (n < 100 ? ",0" : ",")
            suffix = comma + String(n) + suffix
            whole /= 1000
        }
        return (value < 0 ? "−" : "") + String(whole) + suffix
    }

    mutating func plot(_ data: [Double],_ selected: Int,_ bars: Bool,_ inspect: Bool,_ progress: Double) {
        guard width > 40 && height > 36 && !data.isEmpty && data.allSatisfy({ $0.isFinite }) else { return }
        let focus = min(data.count-1,max(0,selected))
        let scale = PlotScale(width: width, count: data.count, columns:bars)
        let annotate = bars && scale.step >= 65 && data.count == 7 && height > 140
        let smallest = data.min() ?? 0
        let highest = data.max() ?? 0
        let floor = height - (bars && smallest < 0 ? (annotate ? 31.0 : 16.0) : 12.0)
        let top = annotate ? 31.0 : 17.0
        // Anchor all columns to zero, including days with net refunds.
        // The ribbon keeps its tighter domain for positive closing balances.
        let low = bars || smallest == highest ? min(0, smallest) : smallest
        let high = max(0, highest)
        let span = high > low ? high - low : 1
        let origin = max(0, low)
        let baseline = floor - (floor - top) * ((origin - low) / span)
        let phase = max(0,min(1,progress))
        ground(floor,top)
        if low < 0 {
            line(xy(4,baseline),xy(width-12,baseline),text.opacity(0.48),1.1)
        }
        var points: [CGPoint] = []
        for i in data.indices {
            let delay = 0.38 * Double(i) / Double(max(1,data.count - 1))
            let part = max(0,min(1,(phase-delay)/0.62))
            let eased = 1 - (1-part)*(1-part)
            let t = (data[i] - origin) / span
            let x = scale.x(i)
            let y = baseline - (floor-top) * t * (0.04 + eased*0.96)
            points.append(xy(x,y))
        }
        if inspect {
            // A narrow beam lines up the value strip with the selected day.
            // Its position comes from the same path used to draw the data.
            let p = points[focus]
            let beamWidth = max(5, min(32, scale.step * 0.65))
            let beam = Path(roundedRect: CGRect(x: p.x - beamWidth / 2, y: 0,
                                               width: beamWidth, height: floor), cornerRadius: beamWidth / 2)
            g.fill(beam, with: sheen([body.opacity(0.15), body.opacity(0.02)], xy(p.x,0), xy(p.x,floor)))
            line(xy(p.x,3), xy(p.x,max(3,p.y-7)), (dark ? ice : base).opacity(0.64), 1.2)
            g.fill(Path(ellipseIn: CGRect(x: p.x - 2.4, y: 1, width: 4.8, height: 4.8)),
                   with: .color(dark ? ice : base))
        }
        if bars {
            for i in points.indices {
                let focusBar = i == focus
                column(points[i], baseline, scale.step, focusBar, inspect && !focusBar, data[i])
                if annotate && phase > 0.55 && !(inspect && focusBar), let label = annotation(data[i]) {
                    if Double(label.utf8.count)*8 < scale.step - 4 {
                        var word = g.resolve(Text(label))
                        word.shading = .color((focusBar && dark ? ice : text).opacity(min(1,(phase-0.55)*2.3)*(inspect && !focusBar ? 0.6 : 1)))
                        g.draw(word,at:xy(points[i].x,points[i].y + (data[i] < 0 ? 19 : -19)))
                    }
                }
            }
        } else {
            ribbon(points, baseline, focus, inspect)
        }
    }
    private mutating func column(_ center: CGPoint,_ floor: Double,_ step: Double,_ active: Bool,_ dim: Bool,_ amount: Double) {
        let size = min(step * (step < 26 ? 0.74 : 0.62),66)
        let dx = min(11.0,size*0.235)
        let dy = dx * (amount < 0 ? -0.74 : 0.74)
        let x = center.x - size/2
        let w = size-dx
        let top = center.y
        let a = xy(x,top), b = xy(x+w,top)
        let c = xy(x+size,top-dy), d = xy(x+dx,top-dy)
        let foot = xy(x,floor), toe = xy(x+w,floor), end = xy(x+size,floor-dy)
        let opacity = dim ? 0.32 : (active ? 1.0 : 0.86)
        if amount == 0 {
            line(xy(x,floor),xy(x+size,floor),body.opacity(opacity),2)
            if active {
                glow(center,min(25,size),body,0.48)
                orb(center,4.0)
            }
            return
        }
        if active { glow(xy(center.x, top),min(40,size*0.76),body,dark ? 0.43 : 0.23) }
        if size > 10 && floor == height - 12 {
            let reflection = polygon([foot,toe,xy(toe.x-11,height),xy(x-11,height)])
            g.fill(reflection,with:sheen([body.opacity(opacity*0.26),base.opacity(0)],foot,xy(x,height)))
        }
        let side = polygon([b,c,end,toe])
        let front = polygon([a,b,toe,foot])
        let topFace = polygon([a,b,c,d])
        g.fill(side, with:sheen([base.opacity(opacity),core.opacity(opacity),base.opacity(opacity*0.42)],c,toe))
        let faceColors = [body.opacity(opacity),base.opacity(opacity*0.95),core.opacity(opacity*0.7)]
        g.fill(front,with:sheen(faceColors,a,foot))
        if size > 8 {
            let highlight = [Color.white.opacity(opacity*0.26),ice.opacity(0.04),base.opacity(0.07),body.opacity(opacity*0.20)]
            g.fill(front,with:sheen(highlight,a,b))
            line(a,foot,ice.opacity(opacity*0.60),0.8)
            line(b,toe,ice.opacity(opacity*0.57),0.86)
            line(c,end,body.opacity(opacity*0.83),0.7)
            line(foot,toe,body.opacity(opacity*0.65),0.8)
        }
        g.fill(topFace,with:sheen([active ? .white : ice.opacity(opacity),body.opacity(opacity)],a,c))
        g.stroke(topFace,with:.color((dark ? ice : base).opacity(opacity)),lineWidth:active ? 1.15 : 0.66)
        if active {
            line(a,b,dark ? Color.white : base,1.7)
            if size < 18 { orb(xy(center.x,top-dy + (amount < 0 ? 4 : -4)),3.8) }
        }
    }

    // Two edges follow the same monotone cubic between sample points. Their
    // shared displacement gives the ribbon its thickness without shifting dates.
    private func curve(_ points: [CGPoint],_ dx: Double,_ dy: Double) -> Path {
        var p = Path()
        p.move(to:xy(points[0].x+dx,points[0].y+dy))
        for i in 1..<points.count {
            let a = points[i-1], b = points[i], mid = (a.x+b.x)/2+dx
            p.addCurve(to:xy(b.x+dx,b.y+dy),control1:xy(mid,a.y+dy),control2:xy(mid,b.y+dy))
        }
        return p
    }
    private mutating func ribbon(_ points: [CGPoint],_ floor: Double,_ focus: Int,_ inspect: Bool) {
        // A single verified balance is a point, never an invented trend.
        if points.count == 1 {
            let p = points[0]
            line(p,xy(p.x,floor),body.opacity(0.84),1.7)
            marker(p,inspect)
            return
        }
        let last = points.count-1
        let dx = points.count > 10 ? 3.0 : 7.0
        let dy = points.count > 10 ? -4.0 : -8.0
        let upper = curve(points,dx,dy)
        let front = curve(points,0,0)
        var pane = front
        pane.addLine(to:xy(points[last].x,floor))
        pane.addLine(to:xy(points[0].x,floor))
        pane.closeSubpath()
        g.fill(pane,with:sheen([body.opacity(0.55),base.opacity(0.33),base.opacity(0.06)],xy(0,0),xy(0,floor)))
        for i in points.indices where points.count == 7 || i == focus {
            let at = points[i]
            line(at,xy(at.x,floor),body.opacity(focus == i ? 0.84 : 0.29),focus == i ? 1.7 : 0.8)
        }
        var rim = front
        rim.addLine(to:xy(points[last].x+dx,points[last].y+dy))
        for i in (1..<points.count).reversed() {
            let a = points[i], b = points[i-1], mid = (a.x+b.x)/2+dx
            rim.addCurve(to:xy(b.x+dx,b.y+dy),control1:xy(mid,a.y+dy),control2:xy(mid,b.y+dy))
        }
        rim.closeSubpath()
        g.fill(rim,with:sheen([ice,body,base,body,ice],xy(0,0),xy(width,height)))
        g.stroke(upper,with:.color((dark ? ice : base).opacity(0.83)),lineWidth:1.1)
        g.stroke(front,with:.color(body.opacity(0.20)),lineWidth:8.0)
        g.stroke(front,with:.color(dark ? ice : base),lineWidth:2.3)
        if points.count == 7 {
            for i in points.indices where i != focus { orb(points[i],3.7) }
        }
        marker(points[focus],inspect)
    }
    private mutating func marker(_ pt: CGPoint,_ inspect: Bool) {
        glow(pt,inspect ? 25 : 20,body,inspect ? 0.8 : 0.65)
        if inspect {
            let outer = Path(ellipseIn: CGRect(x: pt.x-10, y: pt.y-10, width: 20, height: 20))
            g.stroke(outer, with: .color((dark ? Color.white : base).opacity(0.9)), lineWidth: 1.5)
        }
        orb(pt,inspect ? 7.4 : 6.8)
    }
    private mutating func orb(_ p: CGPoint,_ r: Double) {
        let ball = Path(ellipseIn:CGRect(x:p.x-r,y:p.y-r,width:r*2,height:r*2))
        let light = xy(p.x-r*0.29,p.y-r*0.37)
        g.fill(ball,with:.radialGradient(Gradient(colors:[.white,ice,body,core]),center:light,startRadius:0,endRadius:r*1.34))
        g.stroke(ball,with:.color((dark ? ice : base).opacity(0.88)),lineWidth:0.91)
    }
}
