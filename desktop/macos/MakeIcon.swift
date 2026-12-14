import AppKit

// Geometry and solid colors of the approved public/nexos-app-icon.svg.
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
    let tile = CGPath(roundedRect: CGRect(x: 0, y: 0, width: 1024, height: 1024), cornerWidth: 224, cornerHeight: 224, transform: nil)
    context.addPath(tile)
    context.setFillColor(color(12, 16, 27))
    context.fillPath()

    let orbitColor = color(127, 167, 216)
    let ringColor = color(201, 221, 248)
    var orbitTransform = CGAffineTransform(translationX: 512, y: 512).rotated(by: -.pi / 5)
    let ellipse = CGPath(ellipseIn: CGRect(x: -326, y: -120, width: 652, height: 240), transform: &orbitTransform)
    context.addPath(ellipse)
    context.setStrokeColor(orbitColor)
    context.setLineWidth(32)
    context.strokePath()

    context.setStrokeColor(ringColor)
    context.setLineWidth(67)
    context.setLineCap(.round)
    context.addArc(center: CGPoint(x: 512, y: 512), radius: 270, startAngle: -.pi / 60, endAngle: 298 * .pi / 180, clockwise: false)
    context.strokePath()

    let front = CGMutablePath()
    front.move(to: CGPoint(x: 326, y: 0))
    let k: CGFloat = 0.5522847498307936
    front.addCurve(to: CGPoint(x: 0, y: 120), control1: CGPoint(x: 326, y: 120*k), control2: CGPoint(x: 326*k, y: 120))
    front.addCurve(to: CGPoint(x: -326, y: 0), control1: CGPoint(x: -326*k, y: 120), control2: CGPoint(x: -326, y: 120*k))
    if let transformed = front.copy(using: &orbitTransform) {
        context.addPath(transformed)
        context.setStrokeColor(orbitColor)
        context.setLineWidth(32)
        context.strokePath()
    }
    context.setFillColor(ringColor)
    context.fillEllipse(in: CGRect(x: 775.740-44, y: 320.382-44, width: 88, height: 88))
    NSGraphicsContext.restoreGraphicsState()
    guard let png = bitmap.representation(using: .png, properties: [:]) else { throw NSError(domain: "OrbitIcon", code: 1) }
    return png
}
for size in [16,32,128,256,512] {
    try image(size).write(to: folder.appendingPathComponent("icon_\(size)x\(size).png"))
    try image(size * 2).write(to: folder.appendingPathComponent("icon_\(size)x\(size)@2x.png"))
}
