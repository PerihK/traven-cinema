import AVFoundation
import Foundation

guard CommandLine.arguments.count >= 3 else {
    fputs("Usage: swift compress-video.swift <input.mp4> <output.mp4> [width] [height] [bitrate]\n", stderr)
    exit(2)
}

let inURL = URL(fileURLWithPath: CommandLine.arguments[1])
let outURL = URL(fileURLWithPath: CommandLine.arguments[2])
let targetW = CommandLine.arguments.count > 3 ? Int(CommandLine.arguments[3]) ?? 1440 : 1440
let targetH = CommandLine.arguments.count > 4 ? Int(CommandLine.arguments[4]) ?? 810 : 810
let bitrate = CommandLine.arguments.count > 5 ? Int(CommandLine.arguments[5]) ?? 2_800_000 : 2_800_000

try? FileManager.default.removeItem(at: outURL)

let asset = AVURLAsset(url: inURL)
let sem = DispatchSemaphore(value: 0)
var videoTrack: AVAssetTrack?
Task {
    videoTrack = try? await asset.loadTracks(withMediaType: .video).first
    sem.signal()
}
sem.wait()

guard let track = videoTrack else {
    fputs("No video track found\n", stderr)
    exit(1)
}

let reader = try AVAssetReader(asset: asset)
let readerOut = AVAssetReaderTrackOutput(
    track: track,
    outputSettings: [kCVPixelBufferPixelFormatTypeKey as String: kCVPixelFormatType_420YpCbCr8BiPlanarVideoRange]
)
readerOut.alwaysCopiesSampleData = false
reader.add(readerOut)

let writer = try AVAssetWriter(outputURL: outURL, fileType: .mp4)
writer.shouldOptimizeForNetworkUse = true

let writerIn = AVAssetWriterInput(
    mediaType: .video,
    outputSettings: [
        AVVideoCodecKey: AVVideoCodecType.h264,
        AVVideoWidthKey: targetW,
        AVVideoHeightKey: targetH,
        AVVideoScalingModeKey: AVVideoScalingModeResizeAspectFill,
        AVVideoCompressionPropertiesKey: [
            AVVideoAverageBitRateKey: bitrate,
            AVVideoProfileLevelKey: AVVideoProfileLevelH264HighAutoLevel,
            AVVideoMaxKeyFrameIntervalKey: 48,
            AVVideoAllowFrameReorderingKey: true,
        ],
    ]
)
writerIn.expectsMediaDataInRealTime = false
writer.add(writerIn)

guard reader.startReading(), writer.startWriting() else {
    fputs("Failed to start reader/writer\n", stderr)
    exit(1)
}
writer.startSession(atSourceTime: .zero)

let done = DispatchSemaphore(value: 0)
let q = DispatchQueue(label: "encode")
writerIn.requestMediaDataWhenReady(on: q) {
    while writerIn.isReadyForMoreMediaData {
        if let sample = readerOut.copyNextSampleBuffer() {
            writerIn.append(sample)
        } else {
            writerIn.markAsFinished()
            writer.finishWriting { done.signal() }
            break
        }
    }
}
done.wait()

if writer.status != .completed {
    fputs("Write failed: \(writer.error?.localizedDescription ?? "unknown")\n", stderr)
    exit(1)
}
print("OK \(outURL.lastPathComponent)")
