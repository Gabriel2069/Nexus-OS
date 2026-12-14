import AppKit

// Native rendering of the Crivo 06 optical-weight revision public/nexos-app-icon.svg.
// Preserve the 1024-unit geometry, layer order, stroke widths and diagonal gradients.
// The SVG uses a top-left origin, so flip the drawing coordinate system.
let folder = URL(fileURLWithPath: CommandLine.arguments[1], isDirectory: true)
try FileManager.default.createDirectory(at: folder, withIntermediateDirectories: true)

func color(_ r: CGFloat, _ g: CGFloat, _ b: CGFloat) -> CGColor {
    NSColor(srgbRed: r / 255, green: g / 255, blue: b / 255, alpha: 1).cgColor
}

func image(_ size: Int) throws -> Data {
    let bitmap = NSBitmapImageRep(bitmapDataPlanes: nil, pixelsWide: size, pixelsHigh: size, bitsPerSample: 8, samplesPerPixel: 4, hasAlpha: true, isPlanar: false, colorSpaceName: .deviceRGB, bytesPerRow: 0, bitsPerPixel: 0)!
    NSGraphicsContext.saveGraphicsState()
    NSGraphicsContext.current = NSGraphicsContext(bitmapImageRep: bitmap)
    let context = NSGraphicsContext.current!.cgContext
    context.translateBy(x: 0, y: CGFloat(size))
    context.scaleBy(x: CGFloat(size) / 1024, y: -CGFloat(size) / 1024)
    context.setAllowsAntialiasing(true)
    context.setShouldAntialias(true)
    // Explicit transparent canvas, matching the other Orbit app icons.
    context.clear(CGRect(x: 0, y: 0, width: 1024, height: 1024))

    // Optical footprint +8%, centered; the canvas stays transparent and geometry unchanged.
    context.translateBy(x: 512, y: 512)
    context.scaleBy(x: 1.08, y: 1.08)
    context.translateBy(x: -512, y: -512)
    let deepBlue = color(61, 99, 166)
    let mainGradient = CGGradient(colorsSpace: CGColorSpace(name: CGColorSpace.sRGB),
                                  colors: [color(168, 209, 255), deepBlue] as CFArray,
                                  locations: [0, 1])!
    let orbitGradient = CGGradient(colorsSpace: CGColorSpace(name: CGColorSpace.sRGB),
                                   colors: [color(127, 167, 216), deepBlue] as CFArray,
                                   locations: [0, 1])!

    // The SVG's orbital gradient rotates +36° in the ellipse's -36° local frame.
    // Both gradients therefore run from (0,0) to (1024,1024) in global coordinates.
    func paint(_ path: CGPath, gradient: CGGradient, width: CGFloat? = nil,
               cap: CGLineCap = .round) {
        context.saveGState()
        context.addPath(path)
        if let width = width {
            context.setLineWidth(width)
            context.setLineCap(cap)
            context.setLineJoin(.round)
            context.replacePathWithStrokedPath()
        }
        context.clip()
        context.drawLinearGradient(gradient, start: .zero,
                                   end: CGPoint(x: 1024, y: 1024),
                                   options: [.drawsBeforeStartLocation, .drawsAfterEndLocation])
        context.restoreGState()
    }
    var orbitTransform = CGAffineTransform(translationX: 512, y: 512).rotated(by: -.pi / 5)
    let ellipse = CGPath(ellipseIn: CGRect(x: -326, y: -120, width: 652, height: 240), transform: &orbitTransform)
    paint(ellipse, gradient: orbitGradient, width: 48)

    let ring = CGMutablePath()
    ring.addArc(center: CGPoint(x: 512, y: 512), radius: 270,
                startAngle: -.pi / 60, endAngle: 298 * .pi / 180, clockwise: false)
    paint(ring, gradient: mainGradient, width: 90)

    let front = CGMutablePath()
    front.move(to: CGPoint(x: 326, y: 0))
    let k: CGFloat = 0.5522847498307936
    front.addCurve(to: CGPoint(x: 0, y: 120), control1: CGPoint(x: 326, y: 120*k), control2: CGPoint(x: 326*k, y: 120))
    front.addCurve(to: CGPoint(x: -326, y: 0), control1: CGPoint(x: -326*k, y: 120), control2: CGPoint(x: -326, y: 120*k))
    if let transformed = front.copy(using: &orbitTransform) {
        paint(transformed, gradient: orbitGradient, width: 48)
    }
    let satellite = CGPath(ellipseIn: CGRect(x: 775.740-44, y: 320.382-44, width: 88, height: 88), transform: nil)
    paint(satellite, gradient: mainGradient)
    // Check the exported canvas has transparent corners before iconutil packaging.
    for (x, y) in [(0, 0), (size - 1, 0), (0, size - 1), (size - 1, size - 1)] {
        guard let pixel = bitmap.colorAt(x: x, y: y), pixel.alphaComponent == 0 else {
            fatalError("Orbit icon background is not transparent")
        }
    }
    NSGraphicsContext.restoreGraphicsState()
    guard let png = bitmap.representation(using: .png, properties: [:]) else { throw NSError(domain: "OrbitIcon", code: 1) }
    return png
}
for size in [16,32,128,256,512] {
    try image(size).write(to: folder.appendingPathComponent("icon_\(size)x\(size).png"))
    try image(size * 2).write(to: folder.appendingPathComponent("icon_\(size)x\(size)@2x.png"))
}
