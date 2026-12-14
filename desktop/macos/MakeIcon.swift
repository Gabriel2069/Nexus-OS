import AppKit
let folder = URL(fileURLWithPath: CommandLine.arguments[1], isDirectory: true)
try FileManager.default.createDirectory(at: folder, withIntermediateDirectories: true)
func image(_ size: Int) throws -> Data {
    let side = CGFloat(size)
    let bitmap = NSBitmapImageRep(bitmapDataPlanes: nil, pixelsWide: size, pixelsHigh: size, bitsPerSample: 8, samplesPerPixel: 4, hasAlpha: true, isPlanar: false, colorSpaceName: .deviceRGB, bytesPerRow: 0, bitsPerPixel: 0)!
    NSGraphicsContext.saveGraphicsState()
    NSGraphicsContext.current = NSGraphicsContext(bitmapImageRep: bitmap)
    let context = NSGraphicsContext.current!.cgContext
    context.scaleBy(x: side / 100, y: side / 100)
    let tile = CGPath(roundedRect: CGRect(x: 7, y: 7, width: 86, height: 86), cornerWidth: 23, cornerHeight: 23, transform: nil)
    context.addPath(tile)
    context.setFillColor(NSColor(srgbRed: 0.047, green: 0.063, blue: 0.106, alpha: 1).cgColor)
    context.fillPath()
    context.setStrokeColor(NSColor(srgbRed: 0.655, green: 0.788, blue: 0.965, alpha: 1).cgColor)
    context.setLineWidth(5)
    context.setLineCap(.round)
    context.addArc(center: CGPoint(x: 50, y: 50), radius: 29, startAngle: 0.14, endAngle: 5.55, clockwise: false)
    context.strokePath()
    context.saveGState()
    context.translateBy(x: 50, y: 50)
    context.rotate(by: .pi / 5)
    context.setLineWidth(2.4)
    context.strokeEllipse(in: CGRect(x: -34, y: -12, width: 68, height: 24))
    context.restoreGState()
    context.setFillColor(NSColor(srgbRed: 0.79, green: 0.89, blue: 1, alpha: 1).cgColor)
    context.fillEllipse(in: CGRect(x: 70, y: 69, width: 9, height: 9))
    NSGraphicsContext.restoreGraphicsState()
    guard let png = bitmap.representation(using: .png, properties: [:]) else { throw NSError(domain: "OrbitIcon", code: 1) }
    return png
}
for size in [16,32,128,256,512] {
    try image(size).write(to: folder.appendingPathComponent("icon_\(size)x\(size).png"))
    try image(size * 2).write(to: folder.appendingPathComponent("icon_\(size)x\(size)@2x.png"))
}
