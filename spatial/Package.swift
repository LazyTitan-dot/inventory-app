// swift-tools-version: 6.4
import PackageDescription
let package = Package(
    name: "GlassDemo",
    dependencies: [.package(url: "https://github.com/Vitorsilveira31/SwiftUIWeb.git", exact: "0.1.46")],
    targets: [.target(name:"CPanel"), .executableTarget(
        name: "GlassDemo",
        dependencies: [
            "CPanel",
            .product(name: "SwiftUIWeb", package: "swiftuiweb"),
            .product(name: "SwiftUIWebBrowser", package: "swiftuiweb")
        ]
    )]
)
