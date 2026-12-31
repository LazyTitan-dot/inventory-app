#if canImport(SwiftUIWeb)
import SwiftUIWeb
#elseif canImport(Darwin)
import Darwin
#else
import Glibc
#endif

// Progress is time, not frame count, so the end poses are independent of
// display refresh rate. These functions are also used by CheckIcons.swift.
private func ease(_ t: Double, _ first: Double, _ last: Double) -> Double {
    let x = min(1,max(0,(t-first)/(last-first)))
    return x*x*(3-2*x)
}

struct ParcelPose {
    let spread, radius, hinge, backX, backY, frontX, frontY, lift: Double
    init(_ time: Double) {
        let s = ease(time,0.04,0.35)
        spread = s
        radius = 42-11*s
        hinge = 26+16*s+3*(ease(time,0,0.13)-ease(time,0.13,0.27))
        let rear = 2.78*ease(time,0.04,0.51)
        let front = 3.30*ease(time,0.1,0.63)
        let reach = radius/2
        backX = reach*cos(rear)
        backY = 0.47*backX - 1.32*reach*sin(rear)
        frontX = reach*cos(front)
        frontY = -0.47*frontX - 1.32*reach*sin(front)
        lift = 1.13*ease(time,0.4,0.77) - 0.13*ease(time,0.77,1)
    }
}

struct TruckPose {
    static let lap = 13.0 * Double.pi * 8.0 / 3.0
    let travel, axle, tilt, spring, distance, left: Double
    init(_ time: Double) {
        let launch = ease(time,0,0.14)-ease(time,0.14,0.37)
        let brake = ease(time,0.62,0.8)-ease(time,0.8,0.94)
        let settle = ease(time,0.8,0.92)-ease(time,0.92,1)
        let approach = ease(time,0.05,0.57)
        distance = 1-ease(time,0.17,0.88)
        left = 30*distance - 62*(1-approach)
        travel = Self.lap * ease(time,0.01,0.86)
        axle = travel/13
        tilt = -0.077*launch + 0.09*brake - 0.027*settle
        spring = 1.6*launch - 2.25*sin(4*Double.pi*travel/Self.lap) + 1.4*brake - 0.7*settle
    }
}
