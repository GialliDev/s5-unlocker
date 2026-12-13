#import <Foundation/Foundation.h>
#import <JavaScriptCore/JavaScriptCore.h>
#import <IOKit/IOKitLib.h>
#import <IOKit/IOCFPlugIn.h>
#import <IOKit/usb/IOUSBLib.h>
#include <ncurses.h>
#include <locale.h>
#include <signal.h>
#include <unistd.h>
#include "build/engine.h"
#include "build/tests.h"
#include "build/version.h"

static JSContext *context;
static BOOL interactive;
static volatile sig_atomic_t interrupted;
static NSInteger focus, scrollTop;
static NSString *lastView = @"";
static BOOL showLog;
static BOOL hasColor;
enum {
    CP_TITLE = 1, CP_HEADING, CP_LEAD, CP_HINT, CP_NOTE, CP_WARNING,
    CP_KICKER, CP_STEP, CP_PROGRESS, CP_PRIMARY, CP_DANGER,
    CP_SECONDARY, CP_CHOICE, CP_SELECTED, CP_SEPARATOR, CP_GUIDE
};
static void render(void);
static void initColors(void);
static int pairFor(NSInteger pair);
static BOOL activatable(NSArray *rows, NSInteger i) {
    return i >= 0 && i < (NSInteger)rows.count && [rows[i][@"id"] length] > 0 &&
        (rows[i][@"enabled"] == nil || [rows[i][@"enabled"] boolValue]);
}
static NSString *screenName(NSString *ui);
static NSString *progressBar(NSString *text, NSInteger width);
static void footerSegment(int row, int *col, const char *key, const char *desc);
static void signalHandler(int number) { (void)number; interrupted = 1; }
static NSDictionary *success(void) { return @{@"ok": @YES}; }
static NSDictionary *failure(NSString *message) { return @{@"ok": @NO, @"error": message}; }

@protocol NativeExports <JSExport>
- (NSString *)decodeBase64:(NSString *)text;
- (NSDictionary *)chooseDevice;
- (NSDictionary *)openDevice;
- (NSDictionary *)configure:(int)value;
- (NSDictionary *)claim:(int)number;
- (BOOL)isOpen;
- (NSDictionary *)prepare:(int)index;
JSExportAs(write, - (NSDictionary *)write:(int)endpoint bytes:(NSArray *)bytes);
JSExportAs(read, - (NSDictionary *)read:(int)endpoint length:(int)length);
@end

@interface Native : NSObject <NativeExports> {
    IOUSBDeviceInterface300 **device;
    IOUSBInterfaceInterface300 **interface;
    io_service_t service;
    uint64_t identity;
    UInt8 inPipe, outPipe, inEndpoint, outEndpoint;
    BOOL opened;
    CFAbsoluteTime lastPaint;
}
- (void)close;
- (BOOL)disconnected;
@end

static NSArray *cameras(void) {
    NSMutableArray *result = [NSMutableArray array];
    NSMutableDictionary *match = CFBridgingRelease(IOServiceMatching(kIOUSBDeviceClassName));
    match[@kUSBVendorID] = @0x04DA;
    match[@kUSBProductID] = @0x2370;
    io_iterator_t iterator = 0;
    if (IOServiceGetMatchingServices(kIOMainPortDefault, (__bridge_retained CFDictionaryRef)match, &iterator) != KERN_SUCCESS) return result;
    io_service_t item;
    while ((item = IOIteratorNext(iterator))) {
        uint64_t registryID = 0;
        IORegistryEntryGetRegistryEntryID(item, &registryID);
        NSString *serial = CFBridgingRelease(IORegistryEntryCreateCFProperty(item, CFSTR(kUSBSerialNumberString), kCFAllocatorDefault, 0));
        [result addObject:@{@"identity": @(registryID), @"serial": serial ?: @""}];
        IOObjectRelease(item);
    }
    IOObjectRelease(iterator);
    return result;
}

@implementation Native
- (NSString *)decodeBase64:(NSString *)text {
    NSData *data = [[NSData alloc] initWithBase64EncodedString:text options:0];
    return [[NSString alloc] initWithData:data encoding:NSISOLatin1StringEncoding];
}
- (void)close {
    if (interface) {
        (*interface)->USBInterfaceClose(interface);
        (*interface)->Release(interface);
        interface = NULL;
    }
    if (device) {
        if (opened) (*device)->USBDeviceClose(device);
        (*device)->Release(device);
        device = NULL;
    }
    if (service) { IOObjectRelease(service); service = 0; }
    opened = NO;
    inPipe = outPipe = 0;
}
- (BOOL)isOpen { return opened; }
- (BOOL)disconnected {
    if (!opened) return NO;
    for (NSDictionary *camera in cameras()) if ([camera[@"identity"] unsignedLongLongValue] == identity) return NO;
    [self close];
    return YES;
}
- (NSDictionary *)chooseDevice {
    if (!interactive) return failure(@"Device selection requires an interactive terminal.");
    NSInteger selected = 0;
    CFAbsoluteTime refreshed = 0;
    NSArray *list = @[];
    while (YES) {
        if (CFAbsoluteTimeGetCurrent() - refreshed > 0.5) {
            list = cameras();
            refreshed = CFAbsoluteTimeGetCurrent();
            selected = MIN(selected, MAX(0, (NSInteger)list.count - 1));
        }
        erase();
        int titleAttr = pairFor(CP_HEADING) | A_BOLD;
        if (titleAttr) attron(titleAttr);
        mvaddstr(1, 2, "Connect your Lumix S5");
        if (titleAttr) attroff(titleAttr);
        mvaddstr(3, 2, "Single Shot, power off, hold PLAYBACK + AF ON while powering on.");
        mvaddstr(4, 2, "Connect USB-C. Select a camera with arrows and Enter. Esc cancels.");
        NSString *rule = [@"" stringByPaddingToLength:(NSUInteger)MAX(1, COLS - 4) withString:@"-" startingAtIndex:0];
        int sepAttr = pairFor(CP_SEPARATOR) | A_DIM;
        if (sepAttr) attron(sepAttr);
        mvaddnstr(5, 2, rule.UTF8String, MAX(1, COLS - 4));
        if (sepAttr) attroff(sepAttr);
        if (!list.count) {
            int waitAttr = pairFor(CP_HINT) | A_BOLD;
            if (waitAttr) attron(waitAttr);
            mvaddstr(6, 2, "Waiting for a service-mode camera (04DA:2370)...");
            if (waitAttr) attroff(waitAttr);
        }
        for (NSInteger i = 0; i < (NSInteger)list.count && i < LINES - 9; i++) {
            int itemAttr = 0;
            if (i == selected) itemAttr = A_REVERSE | pairFor(CP_SELECTED) | A_BOLD;
            if (itemAttr) attron(itemAttr);
            NSString *label = [NSString stringWithFormat:@"%@Lumix S5   %@   USB ID %@",
                i == selected ? @"> " : @"  ", list[i][@"serial"], list[i][@"identity"]];
            mvaddnstr((int)i + 6, 2, label.UTF8String, MAX(1, COLS - 4));
            if (itemAttr) attroff(itemAttr);
        }
        if (LINES >= 4) {
            int col = 2;
            footerSegment(LINES - 2, &col, "Up/Down", " choose   ");
            footerSegment(LINES - 2, &col, "Enter", " confirm   ");
            footerSegment(LINES - 2, &col, "Esc", " cancel");
        }
        refresh();
        int key = getch();
        if (key == 27 || key == 'q' || interrupted) { interrupted = 0; return failure(@"Camera selection cancelled."); }
        if (key == KEY_UP) selected = MAX(0, selected - 1);
        if (key == KEY_DOWN) selected = MIN(MAX(0, (NSInteger)list.count - 1), selected + 1);
        if ((key == '\n' || key == KEY_ENTER) && list.count) {
            uint64_t nextID = [list[selected][@"identity"] unsignedLongLongValue];
            if (nextID != identity || !opened) { [self close]; identity = nextID; }
            return @{@"ok": @YES, @"identity": [NSString stringWithFormat:@"%llu", identity]};
        }
    }
}
- (NSDictionary *)openDevice {
    if (opened) return success();
    service = IOServiceGetMatchingService(kIOMainPortDefault, IORegistryEntryIDMatching(identity));
    if (!service) return failure(@"Camera disconnected. Reconnect USB-C and try again.");
    IOCFPlugInInterface **plugin = NULL;
    SInt32 score = 0;
    IOReturn rc = IOCreatePlugInInterfaceForService(service, kIOUSBDeviceUserClientTypeID, kIOCFPlugInInterfaceID, &plugin, &score);
    if (rc != kIOReturnSuccess || !plugin) { [self close]; return failure(@"Could not access the USB camera."); }
    HRESULT query = (*plugin)->QueryInterface(plugin, CFUUIDGetUUIDBytes(kIOUSBDeviceInterfaceID300), (LPVOID *)&device);
    (*plugin)->Release(plugin);
    if (query || !device) { [self close]; return failure(@"Could not create the USB device interface."); }
    rc = (*device)->USBDeviceOpen(device);
    if (rc != kIOReturnSuccess) { [self close]; return failure(@"Could not open the camera. Close other camera software and reconnect USB-C."); }
    opened = YES;
    return success();
}
- (NSDictionary *)configure:(int)value {
    if (!opened) return failure(@"Camera disconnected.");
    UInt8 current = 0;
    IOReturn rc = (*device)->GetConfiguration(device, &current);
    if (rc == kIOReturnSuccess && current != value) rc = (*device)->SetConfiguration(device, (UInt8)value);
    return rc == kIOReturnSuccess ? success() : failure(@"Could not select USB configuration 1.");
}
- (NSDictionary *)claim:(int)number {
    if (!opened) return failure(@"Camera disconnected.");
    if (!interface) {
        IOUSBFindInterfaceRequest request = {kIOUSBFindInterfaceDontCare, kIOUSBFindInterfaceDontCare, kIOUSBFindInterfaceDontCare, kIOUSBFindInterfaceDontCare};
        io_iterator_t iterator = 0;
        if ((*device)->CreateInterfaceIterator(device, &request, &iterator) != kIOReturnSuccess) return failure(@"Could not enumerate camera interfaces.");
        io_service_t item;
        while ((item = IOIteratorNext(iterator))) {
            IOCFPlugInInterface **plugin = NULL;
            IOUSBInterfaceInterface300 **candidate = NULL;
            SInt32 score = 0;
            IOReturn rc = IOCreatePlugInInterfaceForService(item, kIOUSBInterfaceUserClientTypeID, kIOCFPlugInInterfaceID, &plugin, &score);
            IOObjectRelease(item);
            if (rc != kIOReturnSuccess || !plugin) continue;
            (*plugin)->QueryInterface(plugin, CFUUIDGetUUIDBytes(kIOUSBInterfaceInterfaceID300), (LPVOID *)&candidate);
            (*plugin)->Release(plugin);
            if (!candidate) continue;
            UInt8 index = 255;
            rc = (*candidate)->GetInterfaceNumber(candidate, &index);
            if (rc == kIOReturnSuccess && index == number && (*candidate)->USBInterfaceOpen(candidate) == kIOReturnSuccess) {
                interface = candidate;
                break;
            }
            (*candidate)->Release(candidate);
        }
        IOObjectRelease(iterator);
        if (!interface) return failure(@"Could not claim camera interface 0. Close other camera software.");
    }
    UInt8 count = 0;
    (*interface)->GetNumEndpoints(interface, &count);
    NSMutableArray *endpoints = [NSMutableArray array];
    for (UInt8 pipe = 1; pipe <= count; pipe++) {
        UInt8 direction = 0, endpoint = 0, type = 0, interval = 0;
        UInt16 packetSize = 0;
        if ((*interface)->GetPipeProperties(interface, pipe, &direction, &endpoint, &type, &packetSize, &interval) != kIOReturnSuccess || type != kUSBBulk) continue;
        if (direction == kUSBIn && !inPipe) { inPipe = pipe; inEndpoint = endpoint; }
        if (direction == kUSBOut && !outPipe) { outPipe = pipe; outEndpoint = endpoint; }
        [endpoints addObject:@{@"type": @"bulk", @"direction": direction == kUSBIn ? @"in" : @"out", @"endpointNumber": @(endpoint)}];
    }
    if (!inPipe || !outPipe) return failure(@"Camera USB bulk endpoints were not found.");
    return @{@"ok": @YES, @"endpoints": endpoints};
}
- (void)paintProgress {
    if (interactive && CFAbsoluteTimeGetCurrent() - lastPaint > 0.15) {
        lastPaint = CFAbsoluteTimeGetCurrent();
        render();
    }
}
- (NSDictionary *)prepare:(int)index {
    [self paintProgress];
    if (!interface) return failure(@"Camera disconnected.");
    IOUSBDevRequestTO request = {0};
    request.bmRequestType = 0x40;
    request.wIndex = (UInt16)index;
    request.noDataTimeout = request.completionTimeout = 4000;
    IOReturn rc = (*interface)->ControlRequestTO(interface, 0, &request);
    return rc == kIOReturnSuccess ? success() : failure(@"USB control transfer failed. Check the camera connection.");
}
- (NSDictionary *)write:(int)endpoint bytes:(NSArray *)bytes {
    if (!interface || endpoint != outEndpoint || bytes.count > 1030) return failure(@"Invalid USB output transfer.");
    NSMutableData *data = [NSMutableData dataWithLength:bytes.count];
    uint8_t *buffer = data.mutableBytes;
    for (NSUInteger i = 0; i < bytes.count; i++) buffer[i] = [bytes[i] unsignedCharValue];
    IOReturn rc = (*interface)->WritePipeTO(interface, outPipe, buffer, (UInt32)bytes.count, 4000, 4000);
    return rc == kIOReturnSuccess ? success() : failure(@"USB write failed. Check the camera connection.");
}
- (NSDictionary *)read:(int)endpoint length:(int)length {
    if (!interface || endpoint != inEndpoint || length < 1 || length > 1030) return failure(@"Invalid USB input transfer.");
    uint8_t buffer[1030];
    UInt32 actual = (UInt32)length;
    IOReturn rc = (*interface)->ReadPipeTO(interface, inPipe, buffer, &actual, 4000, 4000);
    if (rc != kIOReturnSuccess || actual > (UInt32)length) return failure(@"USB read failed. Check the camera connection.");
    NSMutableArray *bytes = [NSMutableArray arrayWithCapacity:actual];
    for (UInt32 i = 0; i < actual; i++) [bytes addObject:@(buffer[i])];
    return @{@"ok": @YES, @"bytes": bytes};
}
@end

static NSDictionary *snapshot(void) {
    return [[context[@"terminal"] invokeMethod:@"snapshot" withArguments:@[]] toDictionary];
}

static NSArray *wrapped(NSString *text, NSInteger width) {
    NSMutableArray *lines = [NSMutableArray array];
    NSMutableString *line = [NSMutableString string];
    for (NSString *word in [text componentsSeparatedByString:@" "]) {
        if (line.length && line.length + word.length + 1 > (NSUInteger)width) {
            [lines addObject:[line copy]];
            [line setString:@""];
        }
        if (line.length) [line appendString:@" "];
        [line appendString:word];
    }
    if (line.length) [lines addObject:line];
    return lines;
}

static int pairFor(NSInteger pair) { return hasColor ? COLOR_PAIR((short)pair) : 0; }

static void initColors(void) {
    if (!has_colors()) { hasColor = NO; return; }
    start_color();
    hasColor = YES;
    short bg = COLOR_BLACK, def = COLOR_WHITE;
    if (use_default_colors() == OK) { bg = -1; def = -1; }
    init_pair(CP_TITLE, COLOR_WHITE, COLOR_BLUE);
    init_pair(CP_HEADING, COLOR_CYAN, bg);
    init_pair(CP_LEAD, def, bg);
    init_pair(CP_HINT, COLOR_YELLOW, bg);
    init_pair(CP_NOTE, COLOR_GREEN, bg);
    init_pair(CP_WARNING, COLOR_RED, bg);
    init_pair(CP_KICKER, COLOR_MAGENTA, bg);
    init_pair(CP_STEP, COLOR_CYAN, bg);
    init_pair(CP_PROGRESS, COLOR_YELLOW, bg);
    init_pair(CP_PRIMARY, COLOR_GREEN, bg);
    init_pair(CP_DANGER, COLOR_RED, bg);
    init_pair(CP_SECONDARY, def, bg);
    init_pair(CP_CHOICE, COLOR_CYAN, bg);
    init_pair(CP_SELECTED, COLOR_GREEN, bg);
    init_pair(CP_SEPARATOR, COLOR_BLUE, bg);
    init_pair(CP_GUIDE, COLOR_CYAN, bg);
}

static NSString *screenName(NSString *ui) {
    NSDictionary *names = @{@"disclaimer": @"Before you start", @"waiting": @"Connect camera",
        @"ready": @"Setup wizard", @"commit": @"Apply", @"ram_armed": @"Temporary active",
        @"persistent_armed": @"Always On", @"uninstalled": @"Uninstalled", @"recovery": @"Recovery"};
    return names[ui] ?: ui;
}

static NSString *progressBar(NSString *text, NSInteger width) {
    long percent = 0;
    sscanf(text.UTF8String, "Progress %ld%%", &percent);
    percent = MIN(100L, MAX(0L, percent));
    NSInteger barWidth = MIN(20, MAX(8, width - 20));
    NSMutableString *bar = [NSMutableString stringWithString:@"["];
    NSInteger filled = percent * barWidth / 100;
    for (NSInteger i = 0; i < barWidth; i++) [bar appendString:i < filled ? @"#" : @"-"];
    [bar appendString:@"]"];
    return [NSString stringWithFormat:@"Progress %@ %ld%%", bar, percent];
}

static void footerSegment(int row, int *col, const char *key, const char *desc) {
    if (*col >= COLS - 2) return;
    if (key && *key) {
        int attr = pairFor(CP_STEP) | A_BOLD;
        if (attr) attron(attr);
        mvaddnstr(row, *col, key, MAX(1, COLS - 2 - *col));
        if (attr) attroff(attr);
        *col += (int)strlen(key);
    }
    if (desc && *desc && *col < COLS - 2) {
        attron(A_DIM);
        mvaddnstr(row, *col, desc, MAX(1, COLS - 2 - *col));
        attroff(A_DIM);
        *col += (int)strlen(desc);
    }
}

static int styleForLine(NSDictionary *line) {
    NSString *kind = line[@"kind"] ?: @"";
    NSString *role = line[@"role"] ?: @"";
    if ([line[@"separator"] boolValue]) return pairFor(CP_SEPARATOR) | A_DIM;
    if ([kind isEqualToString:@"error"]) return pairFor(CP_WARNING) | A_BOLD;
    if ([kind isEqualToString:@"warning"]) return pairFor(CP_WARNING) | A_BOLD;
    if ([line[@"heading"] boolValue]) return pairFor(CP_HEADING) | A_BOLD;
    if ([kind isEqualToString:@"lead"]) return pairFor(CP_LEAD) | A_BOLD;
    if ([kind isEqualToString:@"hint"] || [kind isEqualToString:@"progress"]) return pairFor(CP_HINT) | A_BOLD;
    if ([kind isEqualToString:@"note"]) return pairFor(CP_NOTE);
    if ([kind isEqualToString:@"kicker"]) return pairFor(CP_KICKER) | A_BOLD;
    if ([kind isEqualToString:@"step"]) return pairFor(CP_STEP) | A_BOLD;
    if ([kind isEqualToString:@"label"]) return pairFor(CP_STEP) | A_DIM;
    if ([kind isEqualToString:@"guide"]) return pairFor(CP_GUIDE);
    if (![line[@"actionable"] boolValue]) return 0;
    if (![line[@"enabled"] boolValue]) return (int)A_DIM;
    if ([role isEqualToString:@"primary"]) return pairFor(CP_PRIMARY) | A_BOLD;
    if ([role isEqualToString:@"danger"]) return pairFor(CP_DANGER) | A_BOLD;
    if ([role isEqualToString:@"secondary"]) return pairFor(CP_SECONDARY) | A_BOLD;
    if ([role isEqualToString:@"choice"]) return pairFor(CP_CHOICE) | ([line[@"selected"] boolValue] ? A_BOLD : 0);
    if ([kind isEqualToString:@"toggle"] || [kind isEqualToString:@"check"])
        return [line[@"selected"] boolValue] ? pairFor(CP_SELECTED) | A_BOLD : 0;
    return (int)A_DIM;
}

static void render(void) {
    NSDictionary *state = snapshot();
    NSArray *rows = state[@"rows"];
    NSString *view = state[@"currentUi"];
    if (![lastView isEqualToString:view]) { focus = 0; scrollTop = 0; lastView = view; }
    focus = MIN(focus, MAX(0, (NSInteger)rows.count - 1));
    // Text rows are never selectable: keep focus on the nearest usable option.
    if (rows.count && !activatable(rows, focus)) {
        NSInteger next = -1;
        for (NSInteger i = focus + 1; i < (NSInteger)rows.count && next < 0; i++)
            if (activatable(rows, i)) next = i;
        for (NSInteger i = focus - 1; i >= 0 && next < 0; i--)
            if (activatable(rows, i)) next = i;
        if (next >= 0) focus = next;
    }
    NSMutableArray *lines = [NSMutableArray array];
    NSInteger focusedLine = 0;
    NSInteger width = MAX(10, COLS - 6);
    NSString *rule = [@"" stringByPaddingToLength:(NSUInteger)MAX(1, COLS - 4) withString:@"-" startingAtIndex:0];
    for (NSInteger i = 0; i < (NSInteger)rows.count; i++) {
        NSDictionary *row = rows[i];
        if (i == focus) focusedLine = lines.count;
        NSString *kind = row[@"kind"] ?: @"";
        NSString *role = row[@"role"] ?: @"";
        BOOL heading = [row[@"heading"] boolValue] || [kind isEqualToString:@"heading"];
        if ([kind isEqualToString:@"separator"]) {
            [lines addObject:@{@"text": rule, @"separator": @YES}];
            continue;
        }
        if (heading && lines.count) [lines addObject:@{@"text": @""}];
        BOOL actionable = [row[@"id"] length] > 0;
        BOOL enabled = row[@"enabled"] == nil || [row[@"enabled"] boolValue];
        BOOL selected = [row[@"selected"] boolValue];
        NSString *marker = @"  ";
        if (actionable) {
            if ([kind isEqualToString:@"toggle"] || [kind isEqualToString:@"check"]) {
                marker = selected ? @"[x] " : @"[ ] ";
            } else if ([role isEqualToString:@"choice"]) {
                marker = selected ? @"(*) " : @"( ) ";
            } else if ([role isEqualToString:@"primary"] || [role isEqualToString:@"danger"]) {
                marker = @">> ";
            } else {
                marker = @"> ";
            }
        } else if ([kind isEqualToString:@"summary"]) {
            marker = @"* ";
        } else if ([kind isEqualToString:@"guide"]) {
            marker = @"- ";
        } else if ([kind isEqualToString:@"error"]) {
            marker = @"! ";
        } else if (heading) {
            marker = @"";
        }
        NSString *text = [marker stringByAppendingString:row[@"text"]];
        if (row[@"enabled"] != nil && !enabled) text = [text stringByAppendingString:@"  [unavailable]"];
        if ([kind isEqualToString:@"progress"]) text = progressBar(text, width);
        for (NSString *part in wrapped(text, width)) {
            [lines addObject:@{@"text": part, @"focus": @(i == focus), @"kind": kind,
                @"role": role, @"heading": @(heading), @"actionable": @(actionable),
                @"enabled": @(enabled), @"selected": @(selected)}];
        }
    }
    if (showLog) {
        [lines removeAllObjects];
        for (NSString *line in [state[@"log"] componentsSeparatedByString:@"\n"])
            for (NSString *part in wrapped(line, width)) {
                NSString *lower = part.lowercaseString;
                BOOL failed = [lower containsString:@"fail"] || [lower containsString:@"error"];
                [lines addObject:@{@"text": part, @"kind": failed ? @"error" : @""}];
            }
    } else {
        if (focusedLine < scrollTop) scrollTop = focusedLine;
        if (focusedLine >= scrollTop + LINES - 7) scrollTop = focusedLine - MAX(1, LINES - 8);
    }
    scrollTop = MAX(0, MIN(scrollTop, MAX(0, (NSInteger)lines.count - MAX(1, LINES - 6))));
    erase();
    NSString *screen = showLog ? @"Details" : screenName(state[@"currentUi"]);
    NSString *title = [NSString stringWithFormat:@" S5 Unlocker %s  |  %@ - %@%@ ",
        WEBSITE_VERSION, screen, state[@"status"], [state[@"busy"] boolValue] ? @"  |  Working..." : @""];
    if ((NSInteger)title.length > COLS) title = [title substringToIndex:(NSUInteger)MAX(0, COLS)];
    title = [title stringByPaddingToLength:(NSUInteger)MAX(0, COLS) withString:@" " startingAtIndex:0];
    int titleAttr = hasColor ? COLOR_PAIR(CP_TITLE) | A_BOLD : A_BOLD | A_REVERSE;
    attron(titleAttr);
    mvaddstr(0, 0, title.UTF8String);
    attroff(titleAttr);
    for (NSInteger i = scrollTop; i < (NSInteger)lines.count && i - scrollTop < LINES - 6; i++) {
        NSDictionary *line = lines[i];
        int attr = styleForLine(line);
        if ([line[@"focus"] boolValue]) attr |= A_REVERSE;
        if (attr) attron(attr);
        mvaddnstr((int)(i - scrollTop) + 2, 2, [line[@"text"] UTF8String], MAX(1, COLS - 4));
        if (attr) attroff(attr);
    }
    if (LINES >= 5) {
        if (LINES >= 6) {
            int ruleAttr = pairFor(CP_SEPARATOR) | A_DIM;
            if (ruleAttr) attron(ruleAttr);
            mvaddnstr(LINES - 4, 2, rule.UTF8String, MAX(1, COLS - 4));
            if (ruleAttr) attroff(ruleAttr);
        }
        int col = 2;
        if (showLog) {
            footerSegment(LINES - 3, &col, "Up/Down", " scroll   ");
            footerSegment(LINES - 3, &col, "PgUp/PgDn", " jump   ");
            footerSegment(LINES - 3, &col, "d", " return");
        } else {
            footerSegment(LINES - 3, &col, "Up/Down", " navigate   ");
            footerSegment(LINES - 3, &col, "Tab", " next option   ");
            footerSegment(LINES - 3, &col, "Enter", " select   ");
            footerSegment(LINES - 3, &col, "d", " details   ");
            footerSegment(LINES - 3, &col, "q", " quit");
        }
        NSString *phase = state[@"commitPhase"];
        if ([phase isEqualToString:@"armed"]) {
            int warnAttr = pairFor(CP_DANGER) | A_BOLD;
            if (warnAttr) attron(warnAttr);
            mvaddnstr(LINES - 2, 2, "Finish or Cancel and undo before exiting.", MAX(1, COLS - 4));
            if (warnAttr) attroff(warnAttr);
        }
    }
    refresh();
}

int main(int argc, const char *argv[]) {
    @autoreleasepool {
        BOOL testing = argc == 2 && strcmp(argv[1], "--self-test") == 0;
        if (argc == 2 && strcmp(argv[1], "--version") == 0) {
            printf("S5 Unlocker %s native macOS TUI\nWebsite SHA-256 %s\n", WEBSITE_VERSION, WEBSITE_SHA256);
            return 0;
        }
        if ((argc > 1 && !testing) || (!testing && !isatty(STDIN_FILENO))) {
            printf("Usage: %s [--version | --self-test]\nRun without arguments in Terminal for the interactive wizard.\n", argv[0]);
            return argc > 1 && strcmp(argv[1], "--help") == 0 ? 0 : 1;
        }
        Native *native = [Native new];
        context = [JSContext new];
        context[@"native"] = native;
        __block NSString *scriptError = nil;
        context.exceptionHandler = ^(JSContext *ctx, JSValue *error) {
            (void)ctx;
            scriptError = [error toString];
        };
        [context evaluateScript:[NSString stringWithUTF8String:(const char *)engine_source]];
        if (scriptError) { fprintf(stderr, "%s\n", scriptError.UTF8String); return 1; }
        if (testing) {
            [context evaluateScript:[NSString stringWithUTF8String:(const char *)tests_source]];
            CFAbsoluteTime deadline = CFAbsoluteTimeGetCurrent() + 120;
            while (![context[@"testDone"] toBool] && !scriptError && CFAbsoluteTimeGetCurrent() < deadline)
                [[NSRunLoop currentRunLoop] runUntilDate:[NSDate dateWithTimeIntervalSinceNow:0.01]];
            NSString *error = scriptError ?: [context[@"testError"] toString];
            if (![context[@"testDone"] toBool] || error.length) { fprintf(stderr, "Self-test failed: %s\n", error.UTF8String); return 1; }
            printf("%s\n", [[context[@"testReport"] toString] UTF8String]);
            return 0;
        }
        setlocale(LC_ALL, "");
        initscr(); cbreak(); noecho(); keypad(stdscr, TRUE); curs_set(0); timeout(100);
        initColors();
        interactive = YES;
        signal(SIGINT, signalHandler);
        signal(SIGTERM, signalHandler);
        BOOL quit = NO;
        while (!quit && !scriptError) {
            @autoreleasepool {
                if ([native disconnected]) [context[@"terminal"] invokeMethod:@"disconnect" withArguments:@[]];
                render();
                NSDictionary *state = snapshot();
                NSArray *rows = state[@"rows"];
                int key = getch();
                if (interrupted) { key = 'q'; interrupted = 0; }
                if (key == 'q') {
                    quit = ![state[@"busy"] boolValue] && ![state[@"commitPhase"] isEqualToString:@"armed"];
                } else if (key == 'd') { showLog = !showLog; scrollTop = 0; }
                else if (showLog) {
                    if (key == KEY_DOWN || key == KEY_NPAGE) scrollTop += key == KEY_NPAGE ? MAX(1, LINES - 6) : 1;
                    if (key == KEY_UP || key == KEY_PPAGE) scrollTop -= key == KEY_PPAGE ? MAX(1, LINES - 6) : 1;
                } else if (key == KEY_DOWN || key == KEY_UP || key == 'j' || key == 'k') {
                    NSInteger direction = (key == KEY_DOWN || key == 'j') ? 1 : -1;
                    for (NSInteger i = focus + direction; i >= 0 && i < (NSInteger)rows.count; i += direction) {
                        if (activatable(rows, i)) { focus = i; break; }
                    }
                } else if (key == '\t' || key == KEY_BTAB) {
                    NSInteger direction = key == '\t' ? 1 : -1;
                    for (NSInteger n = 0; n < (NSInteger)rows.count; n++) {
                        focus = (focus + direction + rows.count) % rows.count;
                        if (activatable(rows, focus)) break;
                    }
                } else if ((key == '\n' || key == ' ' || key == KEY_ENTER) && rows.count) {
                    NSString *identifier = rows[focus][@"id"];
                    if (identifier.length) [context[@"terminal"] invokeMethod:@"activate" withArguments:@[identifier]];
                }
                [[NSRunLoop currentRunLoop] runUntilDate:[NSDate dateWithTimeIntervalSinceNow:0.001]];
            }
        }
        interactive = NO;
        endwin();
        [native close];
        if (scriptError) { fprintf(stderr, "%s\n", scriptError.UTF8String); return 1; }
        return 0;
    }
}
