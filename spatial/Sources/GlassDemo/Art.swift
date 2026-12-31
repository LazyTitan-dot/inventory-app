#if canImport(SwiftUIWeb)
import SwiftUIWeb
#else
import Glibc
#endif

// The paths are specified on a 100 point artboard. The shared light comes from
// upper left. Darker right faces and short bevels stay visible at toolbar scale.
struct JewelPainter {
    typealias Pair = (Double, Double)
    var g: GraphicsContext
    let u: Double
    let phase: Double
    let selected: Bool
    private func ink(_ c: Int) -> Color {
        Color(red: Double((c >> 16) & 255) / 255,
              green: Double((c >> 8) & 255) / 255,
              blue: Double(c & 255) / 255)
    }
    private func point(_ xy: Pair) -> CGPoint {
        CGPoint(x: xy.0 * u, y: xy.1 * u)
    }
    private func rect(_ x: Double,_ y: Double,_ w: Double,_ h: Double) -> CGRect {
        CGRect(x: x*u, y: y*u, width: w*u, height: h*u)
    }
    private mutating func enamel(_ face: Path, _ start: Pair, _ end: Pair, _ light: Int, _ base: Int, _ edge: Double) {
        if light == base {
            g.fill(face, with: .color(ink(light)))
        } else {
            g.fill(face, with: .linearGradient(Gradient(colors: [ink(light),ink(base)]),
                                              startPoint: point(start), endPoint: point(end)))
        }
        if edge > 0 {
            g.stroke(face, with: .color(.white.opacity(edge)), lineWidth: max(0.46, 1.8*u))
        }
    }
    private mutating func panel(_ pts: [Pair], _ light: Int, _ base: Int, _ edge: Double = 0.42) {
        var face = Path()
        face.move(to: point(pts[0]))
        for i in 1..<pts.count { face.addLine(to: point(pts[i])) }
        face.closeSubpath()
        enamel(face, pts[0], pts[pts.count/2], light, base, edge)
    }
    private mutating func plate(_ x: Double,_ y: Double,_ w: Double,_ h: Double,_ r: Double,_ a: Int,_ b: Int,_ edge: Double = 0.38) {
        let face = Path(roundedRect: rect(x,y,w,h), cornerRadius: r*u)
        enamel(face, (x+w*0.24,y), (x+w*0.71,y+h), a, b, edge)
    }
    private mutating func gem(_ x: Double,_ y: Double,_ r: Double,_ a: Int,_ b: Int,_ edge: Double = 0.44) {
        let face = Path(ellipseIn: rect(x-r,y-r,r*2,r*2))
        enamel(face,(x-r*0.5,y-r*0.92),(x+r*0.61,y+r*0.82),a,b,edge)
    }
    private mutating func stroke(_ pts: [Pair],_ width: Double,_ color: Int) {
        var p = Path()
        p.move(to: point(pts[0]))
        for i in 1..<pts.count { p.addLine(to: point(pts[i])) }
        g.stroke(p,with:.color(ink(color)),style:StrokeStyle(lineWidth: width*u,lineCap:.round,lineJoin:.round))
    }
    mutating func paint(_ kind: Route) {
        guard u > 0 else { return }
        if kind != .deliveries {
            g.fill(Path(ellipseIn:rect(10,81,80,15)),with:.color(Color.black.opacity(0.19)))
        }
        switch kind {
        case .home: home()
        case .inventory, .newProduct, .product, .stockOK:
            if selected { unpack() } else { parcel(true) }
        case .studio:
            let lift = jewelPulse(0,0.92)
            g.translateBy(x: 0,y: -4*lift*u)
            parcel(false)
            if lift > 0 { gem(50,26-12*lift,8*lift,0xEEFFFF,0x32FFF7) }
        case .sales, .newSale: bars()
        case .purchases, .newBuy: bag()
        case .stockLow, .priorities, .stockOut: caution()
        case .deliveries: drive()
        case .orders: shop()
        case .reports, .series, .finance: pie()
        case .clients: people()
        case .vendors: towers()
        case .activity, .ticket: clock()
        case .settings: gear()
        case .search: lens()
        case .more:
            for x: Double in [17,50,83] {
                let dy = 23 * jewelPulse((x-17)/165, 0.55)
                gem(x,53-dy,12,0x619AFB,0x0D408E)
                gem(x,49-dy,11,0xDBFDFE,0x16C9F5)
            }
        }
    }

    // Each part leaves and returns to its original pose with zero velocity.
    private func jewelPulse(_ start: Double, _ duration: Double) -> Double {
        let t = (phase-start)/duration
        guard t > 0 && t < 1 else { return 0 }
        let s = sin(Double.pi*t)
        return s*s
    }

    private mutating func home() {
        for i in 0..<4 {
            let lift = jewelPulse(Double(i)*0.145, 0.54)
            let x = 7.0 + Double(i % 2)*45 - 3*lift
            let y = 7.0 + Double(i / 2)*44 - 5*lift
            plate(x+3+3*lift,y+5+5*lift,36,36,9,0x1476EC,0x123C92,0.19)
            plate(x,y,36,34,9,i == 3 ? 0xE2FAFF : 0xA5FDFF,i == 3 ? 0x476BFF : 0x008AE7,0.69+0.3*lift)
            stroke([(x+8,y+5),(x+22+6*lift,y+5)],2.6,0xE5FFFF)
        }
    }
    private mutating func parcel(_ taped: Bool) {
        panel([(8,26),(50,45),(50,95),(8,74)],
              taped ? 0xD9BCFF : 0x78FCFF,taped ? 0x8254F6 : 0x006BF4)
        panel([(50,45),(92,26),(92,74),(50,95)],
              taped ? 0xAF89FF : 0x5079FC,taped ? 0x44269F : 0x4823B3)
        panel([(8,26),(50,6),(92,26),(50,46)],
              taped ? 0xFBECFF : 0xDAFFFB,taped ? 0xBE97FA : 0x4EEBF3,0.75)
        if taped {
            panel([(23,33),(65,13),(77,19),(35,39)],0xFFF7FF,0xF1E3FF,0)
            panel([(23,33),(35,39),(35,56),(23,50)],0xFFF5FF,0xCCB2FF,0)
            stroke([(63,73),(80,65)],4,0xEBDBFF)
        } else {
            panel([(31,26),(50,17),(69,26),(50,35)],0x3853E6,0x4CCFFD)
            stroke([(50,49),(50,82)],3.3,0xC9FCFF)
        }
    }
    // The four flaps rotate around the top edges, with the back pair
    // stopping at a higher angle. Project the short side of each flap.
    private mutating func unpack() {
        let pose = ParcelPose(phase)
        if pose.spread <= 0 { parcel(true); return }
        let r = pose.radius
        let y = pose.hinge
        let d = r * 0.47
        let a: Pair = (50-r,y), b: Pair = (50,y-d)
        let c: Pair = (50+r,y), f: Pair = (50,y+d)
        let bottom = 95 - d
        // Outer faces and the recessed interior.
        panel([a,f,(50,95),(a.0,bottom)],0xDBBFFF,0x8051E9)
        panel([f,c,(c.0,bottom),(50,95)],0xAA82FF,0x44269F)
        panel([a,b,c,f],0x2B1B62,0x9657F3,0.75)
        panel([a,b,(50,y+5),f],0x442282,0xB98DFF,0.21)
        stroke([(50+r*0.32,80),(50+r*0.72,80-d*0.4)],4,0xE6D7FF)
        // The packing tape is split along the seam.
        let tx = 50-r*0.64
        panel([(tx,y+0.36*d),(tx+r*0.27,y+0.63*d),(tx+r*0.27,y+0.63*d+17),(tx,y+0.36*d+17)],0xFFF6FF,0xCDB3FC,0)
        let bx = pose.backX, by = pose.backY
        panel([a,b,(50+bx,b.1+by),(a.0+bx,y+by)],0xF9EAFF,0xAD81FF,0.72)
        panel([b,c,(c.0-bx,y+by),(50-bx,b.1+by)],0xE7CBFF,0x8956FF,0.67)

        // An aqua item emerges from behind the front edge of the carton.
        if pose.lift > 0 {
            let t = pose.lift
            let h = y-22*t
            let w = 15*min(t,1)
            let glow = Path(ellipseIn: rect(50-2*w,h-2*w,4*w,4*w))
            g.fill(glow,with:.radialGradient(Gradient(colors:[ink(0x64FFFF).opacity(0.9),ink(0x39CEFF).opacity(0)]),
                                    center:point((50,h+6)),startRadius:0,endRadius:2*w*u))
            panel([(50-w,h),(50,h-w*0.48),(50+w,h),(50,h+w*0.48)],0xFFFFFF,0x85FFF9,0.8)
            panel([(50-w,h),(50,h+w*0.48),(50,h+1.62*w),(50-w,h+1.14*w)],0xADFDFD,0x3384FF)
            panel([(50+w,h),(50,h+w*0.48),(50,h+1.62*w),(50+w,h+1.14*w)],0x32E6FF,0x5341DC)
            let sparkle = jewelPulse(0.45,0.49)
            if sparkle > 0 {
                let k = 8*sparkle
                let sx = 72.0, sy = 26-16*t
                panel([(sx-k,sy),(sx-2,sy-2),(sx,sy-k),(sx+2,sy-2),(sx+k,sy),(sx+2,sy+2),(sx,sy+k),(sx-2,sy+2)],
                      0xFFFFFF,0x86F9FF,0)
            }
        }
        let dx = pose.frontX, dy = pose.frontY
        panel([a,f,(50+dx,f.1+dy),(a.0+dx,y+dy)],0xFFF7FF,0xAF83FE,0.8)
        panel([c,f,(50-dx,f.1+dy),(c.0-dx,y+dy)],0xEDCDFF,0x9864F9,0.69)
    }

    private mutating func bars() {
        for i in 0..<3 {
            let x = 5.0 + Double(i)*31
            let delay = 0.12*Double(i)
            let height = 33.0 + Double(i)*21
            let y = 91 - height + (height-14)*jewelPulse(delay,0.54) - 5*jewelPulse(delay+0.5,0.25)
            panel([(x,y),(x+19,y),(x+19,91),(x,91)],0x83FBFF,0x049AEC,0.56)
            panel([(x+19,y),(x+27,y-8),(x+27,83),(x+19,91)],0x3184E3,0x0C3E9B,0.22)
            panel([(x,y),(x+8,y-8),(x+27,y-8),(x+19,y)],0xFFFFFF,0x75F6FF,0.7)
            stroke([(x+3,y+3),(x+3,y+13)],2.2,0xC9FFFF)
        }
    }
    private mutating func bag() {
        let lift = 6*jewelPulse(0,0.61)
        let swing = 10*jewelPulse(0.08,0.53) - 4*jewelPulse(0.57,0.4)
        let base = 7*jewelPulse(0.09,0.58)
        plate(32,8-lift,36,54,18,0xCEFFF8,0x26D6BB)
        plate(40,16-lift,20,31,10,0x146E72,0x164256,0)
        panel([(14,32-lift),(22,25-lift),(87,25-lift),(80,32-lift)],0xD7FFF0,0x64EDCD)
        panel([(80,32-lift),(87,25-lift),(95,82-base),(86,91-base)],0x149D93,0x065272)
        panel([(14,32-lift),(80,32-lift),(86,91-base),(7,91-base)],0xA6FFDC,0x0FB39E,0.61)
        let tip = 64-lift-0.045*swing*swing
        stroke([(30,48-lift),(33+swing,58-lift),(40+swing,tip),(52+swing,tip),(59+swing,58-lift),(62,48-lift)],6.8,0x086D6A)
        gem(30,47-lift,4,0xE6FFF2,0x29BAAA,0)
        gem(62,47-lift,4,0xE6FFF2,0x29BAAA,0)
    }
    private mutating func caution() {
        panel([(50,10),(59,14),(96,80),(90,91),(12,91),(5,83)],0xFFCC4F,0xD85E14,0.25)
        panel([(44,12),(54,11),(92,77),(88,85),(10,85),(6,77)],0xFFF8BA,0xFEA228,0.78)
        plate(44,33,11,28,5,0x834117,0x562006,0)
        gem(49.5,72,6,0x743616,0x552108,0)
        stroke([(15,76),(29,51)],2.5,0xFFF7B0)
    }
    // A single transit through the window of the icon. The tyres stay on
    // the ground as the sprung body pitches under acceleration and braking.
    private mutating func drive() {
        let pose = TruckPose(phase)
        // The camera follows the van as it draws near, then settles at
        // full size. Only one silhouette crosses the icon at any time.
        let zoom = 1 - 0.45 * pose.distance
        g.translateBy(x:pose.left*u, y:67*(1-zoom)*u)
        var layer = JewelPainter(g:g,u:u*zoom,phase:phase,selected:selected)
        layer.vehicle(pose)
        g = layer.g
    }
    private mutating func vehicle(_ pose: TruckPose) {
        g.fill(Path(ellipseIn:rect(8,82,86,12)),with:.color(.black.opacity(0.21)))
        if pose.left > 2 {
            stroke([(-28,38),(-4,38)],5,0x65FCE6)
            stroke([(-14,52),(-4,52)],4,0x80E4FF)
            stroke([(-34,66),(-7,66)],3,0xA8FFF9)
        }
        let axle = g
        g.translateBy(x: 49*u, y: (77+pose.spring)*u)
        g.rotate(by:.radians(pose.tilt))
        g.translateBy(x: -49*u, y: -77*u)
        vanBody()
        g = axle
        for x: Double in [23,74] {
            gem(x,77,13,0x395581,0x081529,0.67)
            gem(x,77,6,0xF0FFFF,0x6E98BF)
            for k in 0..<3 {
                let a = pose.axle + Double(k)*2*Double.pi/3
                stroke([(x,77),(x+9*cos(a),77+9*sin(a))],2.8,0xCEFFFF)
            }
        }
    }
    private mutating func vanBody() {
        panel([(4,26),(14,17),(65,17),(56,26)],0xF3FFFF,0x83FFEE)
        panel([(56,26),(65,17),(65,63),(56,74)],0x4AC9CF,0x0C5978)
        plate(4,25,53,51,5,0xC1FFF1,0x16C4A3,0.65)
        panel([(59,37),(66,30),(83,30),(76,37)],0xCDFFF5,0x41D4D4)
        panel([(59,37),(77,37),(92,55),(92,76),(59,76)],0x62FFE3,0x0F9F9C)
        panel([(77,37),(83,30),(97,50),(97,70),(92,76),(92,55)],0x1DA6B2,0x084965,0.2)
        panel([(65,42),(75,42),(85,56),(65,56)],0x377DA9,0x102E55,0.57)
        stroke([(13,43),(42,43)],5,0xF1FFFF)
        stroke([(13,53),(29,53)],4,0xF1FFFF)
        plate(84,62,8,6,2,0xFFFEE4,0xFFB642)
    }
    private mutating func shop() {
        plate(18,36,70,55,6,0x3384D8,0x123E8D)
        plate(12,37,70,54,6,0xC1F5FF,0x559EF5)
        plate(21,56,19,35,3,0x123662,0x366CAA)
        plate(47,56,26,20,3,0x103D82,0x37D6FF)
        let lightLevel = jewelPulse(0.25,0.7)
        if lightLevel > 0 {
            g.fill(Path(roundedRect:rect(47,56,26,20),cornerRadius:3*u),with:.color(ink(0xFFF1B8).opacity(lightLevel)))
        }
        for i in 0..<5 {
            let x = 5.0 + 18.0*Double(i)
            let a = 17.0 + 13.2*Double(i)
            let drop = 36 - 16*jewelPulse(0.07*Double(i),0.62)
            let bright = i % 2 == 0
            let light = bright ? 0x58E9FF : 0xFFFFFF
            let deep = bright ? 0x1876E6 : 0x9DD6FF
            plate(x,drop-5,18,19,8,bright ? 0x2DABFF : 0xFFFFFF,bright ? 0x1139A3 : 0x79ADE9)
            panel([(a,11),(a+13.2,11),(x+18,drop),(x,drop)],light,deep,0.22)
        }
    }
    private mutating func pie() {
        // Elliptical disk with an elevated, separated sector.
        let lift = jewelPulse(0,0.88)
        let cx = 46 - 4*lift
        let cy = 45 + 5*lift
        let sx = 54 + 4*lift
        let sy = 37 - 5*lift
        for i in 0..<2 {
            let shift = i == 0 ? 14.0 : 0.0
            var big: [Pair] = [(cx,cy+shift)]
            for k in 0...27 {
                let a = Double(k)*Double.pi/18
                big.append((cx+41*cos(a),cy+32*sin(a)+shift))
            }
            panel(big,i == 0 ? 0x2360C4 : 0x9EFAFF,i == 0 ? 0x0D3884 : 0x1577EF)
            var small: [Pair] = [(sx,sy+shift)]
            for k in -9...0 {
                let a = Double(k)*Double.pi/18
                small.append((sx+40*cos(a),sy+31*sin(a)+shift))
            }
            panel(small,i == 0 ? 0x175394 : 0xD9FEFF,i == 0 ? 0x443BAC : 0x62F0D6)
        }
    }
    private mutating func people() {
        let rear = jewelPulse(0,0.57)
        let front = jewelPulse(0.28,0.62)
        plate(43,46-7*rear,52,34,16,0xAFBEFF,0x5F48CD)
        gem(68+5*rear,31-10*rear,17,0xFFF2FF,0x9774F9)
        plate(5,54-7*front,62,35,16,0x97FAFF,0x197BE0,0.64)
        gem(36-5*front,31-8*front,21,0xC9FDFF,0x38B4F1,0.74)
    }
    private mutating func towers() {
        for i in 0..<2 {
            let x = i == 0 ? 47.0 : 6.0
            let y = i == 0 ? 37.0 : 16.0
            panel([(x,y),(x+10,y-8),(x+48,y-8),(x+38,y)],0xFFFFFF,0xB3EBFF)
            panel([(x+38,y),(x+48,y-8),(x+48,83),(x+38,91)],0x3777B7,0x1E386C)
            panel([(x,y),(x+38,y),(x+38,91),(x,91)],0xABE5FF,0x5489E9)
            for k in 0..<(3-i) {
                let top = y+10+Double(k)*17
                let delay = 0.14*Double(2-k) + 0.12*Double(i)
                for j in 0..<2 {
                    let light = jewelPulse(delay+0.07*Double(j),0.52)
                    let left = x+7+15*Double(j)
                    plate(left,top,8,9,1,0x173968,0x296B9D,0)
                    if light > 0 {
                        g.fill(Path(roundedRect:rect(left,top,8,9),cornerRadius:u),with:.color(ink(0xFFFAAF).opacity(light)))
                    }
                }
            }
        }
    }
    private mutating func clock() {
        gem(51,52,43,0x637CD7,0x1F3779)
        gem(48,46,41,0xC0FFFF,0x3BB6EE)
        gem(48,46,33,0x1C4983,0x12335F)
        let turn = phase*(2-phase) - 1
        let minute = turn * 2 * Double.pi
        let hour = minute / 12
        let hx = 48 + 17*cos(hour) - 8*sin(hour)
        let hy = 47 + 17*sin(hour) + 8*cos(hour)
        stroke([(48+23*sin(minute),47-23*cos(minute)),(48,47),(hx,hy)],7,0xC0FDF9)
    }
    private mutating func gear() {
        let turn = phase*phase*(3-2*phase) - 0.075*jewelPulse(0,0.21) + 0.06*jewelPulse(0.72,0.28)
        let angle = phase == 1 ? 0 : turn * Double.pi/2
        for i in 0...1 {
            var teeth: [Pair] = []
            for j in 0..<8 {
                for k in 0..<4 {
                    let a = (Double(j)*4+Double(k))*Double.pi/16 + angle
                    let r = k == 1 || k == 2 ? 45.0 : 34.0
                    let shift = i == 0 ? 4.0 : 0.0
                    teeth.append((48+shift+r*cos(a),47+shift+r*sin(a)))
                }
            }
            panel(teeth,i == 0 ? 0x7697BB : 0xFFFFFF,i == 0 ? 0x173A72 : 0x6C97CC,0.4)
        }
        gem(48,47,21,0x5578A4,0xD7F3FF)
        gem(48,47,14,0x10243E,0x2A5377)
    }
    private mutating func lens() {
        stroke([(64,63),(87,87)],19,0xB46419)
        stroke([(65,62),(87,84)],14,0xFFBB42)
        gem(43,44,38,0xFFCB4D,0xD77820)
        gem(41,40,36,0xFFFBC5,0xFFAE23)
        gem(41,40,27,0x5CACE3,0x142C65)
        stroke([(23,36),(26,30),(34,24)],4.8,0xC1FFFF)
    }
}
