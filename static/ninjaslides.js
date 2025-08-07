console.log("js file is running")

let slides = [];
let currentSlide = 0;

async function fetchSlides() {
    console.log("Running fetchSlides function");
    try {
        document.querySelector('.generate-btn').disabled = true;

        // Define the base prompts to send in the request
        const basePrompts = [
            "improving hair and skin health",
            "overcoming water-related skin issues",
            "finding sleek and modern bathroom products",
            "the benefits of using filtered water",
            "how to choose the right showerhead"
        ];

        // Send a POST request with JSON body
        const response = await fetch('http://127.0.0.1:5000/generate-slides', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json' // Set the Content-Type to application/json
            },
            body: JSON.stringify({ base_prompts: basePrompts }) // Send the base prompts as JSON
        });

        // Check if the response is OK
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }

        // Store the slides data in the global variable
        slides = await response.json();
        console.log("Slides:", slides); // Log the slide data to the console

        // console.log(index)

        // Check if slides is an array and has at least one slide
        if (Array.isArray(slides) && slides.length > 0) {
            console.log("Slides array is valid. Number of slides:", slides.length);
            renderSlides(slides[0]); // Pass the slides data to the render function
        } else {
            console.error("No slides available or invalid response format");
            document.getElementById('slideshow').innerHTML = "<p>No slides available.</p>";
        }
    } catch (error) {
        console.error("Error fetching slides:", error);
        document.getElementById('slideshow').innerHTML = "<p>Failed to load slides.</p>";
    } finally {
        document.querySelector('.generate-btn').disabled = false; // Re-enable the button
    }
}

// Export slides as JPEG images in a ZIP file
// async function exportSlidesAsZip() {
//     console.log("Exporting slides as ZIP...");
//     if (slides.length === 0) {
//         alert("Failed to export: No slides available.");
//         return; // Exit the function early
//     }
//     try {
//         // Create a ZIP file
//         const zip = new JSZip();

//         for (let i = 0; i < slides.length; i++) {
//             const slide = slides[i];
//             const imageUrl = slide.image_url;

//             // Fetch the image as a blob
//             const imageResponse = await fetch(imageUrl);
//             const imageBlob = await imageResponse.blob();

//             // Add the image blob to the ZIP file
//             zip.file(`slide_${i + 1}.jpeg`, imageBlob);
//         }

//         // Generate the ZIP file
//         const zipBlob = await zip.generateAsync({ type: "blob" });

//         // Create a link to download the ZIP file
//         const url = window.URL.createObjectURL(zipBlob);
//         const a = document.createElement('a');
//         a.style.display = 'none';
//         a.href = url;
//         a.download = 'slides.zip';
//         document.body.appendChild(a);
//         a.click();
//         window.URL.revokeObjectURL(url);
//         alert("ZIP exported successfully.");
//     } catch (error) {
//         console.error("Error exporting slides:", error);
//     }
// }

async function exportSlidesAsZip() {
    console.log("Exporting slides as ZIP...");

    if (!slides || slides.length === 0) {
        alert("No slides available to export.");
        return;
    }

    try {
        // Create a new ZIP instance
        const zip = new JSZip();

        for (let i = 0; i < slides.length; i++) {
            const slide = slides[i];

            // Check if images exist
            if (!slide.images) {
                console.error(`Slide ${i + 1} has no images.`);
                continue; // Skip slides without images
            }

            const imageOrder = [
                { url: slide.images.hook_image.url, text: slide.images.hook_image.overlay },
                { url: slide.images.filler1_image.url, text: slide.images.filler1_image.overlay },
                { url: slide.images.filler2_image.url, text: slide.images.filler2_image.overlay },
                { url: slide.images.filler3_image.url, text: slide.images.filler3_image.overlay },
                { url: slide.images.bait_image.url, text: slide.images.bait_image.overlay },
                { url: slide.images.cta_image.url ,text: slide.images.cta_image.overlay }
            ];

            // Process each image in the slide
            for (const item of imageOrder) {
                const imageUrl = item.url; // A
                try {
                    const response = await fetch(imageUrl);
                    if (!response.ok) {
                        throw new Error(`Failed to fetch image: ${imageUrl}`);
                    }

                    // Convert the image to a blob
                    const imageBlob = await response.blob();
                    const img = new Image();
                    img.src = URL.createObjectURL(imageBlob);

                    // Wait for the image to load
                    await new Promise((resolve) => (img.onload = resolve));

                    // Create a canvas
                    const canvas = document.createElement('canvas');
                    canvas.width = img.naturalWidth;
                    canvas.height = img.naturalHeight;
                    const ctx = canvas.getContext('2d');

                    // Draw the image onto the canvas
                    ctx.drawImage(img, 0, 0);

                    // Add overlay text
                    ctx.fillStyle = 'rgba(0, 0, 0, 0.5)'; // Semi-transparent background
                    ctx.fillRect(0, canvas.height - 50, canvas.width, 50); // Background for text
                    ctx.fillStyle = 'white'; // Text color
                    ctx.font = '20px Arial'; // Font size and family
                    ctx.textAlign = 'center';
                    ctx.fillText(slide.text.cta, canvas.width / 2, canvas.height - 15);

                    // Convert the final canvas to a blob
                    const finalBlob = await new Promise((resolve) =>
                        canvas.toBlob(resolve, 'image/jpeg')
                    );

                    // Add the final image to the ZIP
                    zip.file(`${item.text.replace(/\s+/g, '_')}_${i + 1}.jpeg`, finalBlob);
                } catch (error) {
                    console.error(`Error processing image for slide ${i + 1}:`, error);
                }
            }
        }

        // Generate the ZIP file
        const zipBlob = await zip.generateAsync({ type: 'blob' });

        // Create a download link
        const url = URL.createObjectURL(zipBlob);
        const a = document.createElement('a');
        a.style.display = 'none';
        a.href = url;
        a.download = 'slides.zip';
        document.body.appendChild(a);
        a.click();
        URL.revokeObjectURL(url);

        alert('ZIP exported successfully.');
    } catch (error) {
        console.error('Error exporting slides:', error);
        alert('Failed to export slides as ZIP.');
    }
}


async function exportSlides() {
    console.log("Exporting slides to MP4...");
    try {
        const response = await fetch('http://127.0.0.1:5000/export-slideshow', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ slides: slides })  // Send the current slides data
        });

        if (response.ok) {
            const blob = await response.blob();
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.style.display = 'none';
            a.href = url;
            a.download = 'slideshow.mp4';
            document.body.appendChild(a);
            a.click();
            window.URL.revokeObjectURL(url);
            alert("MP4 exported successfully.");
        } else {
            alert("Failed to export MP4:", response.statusText);
        }
    } catch (error) {
        console.error("Error exporting slides:", error);
    }
}

// Enable navigation buttons
function enableNavigation() {
    document.querySelector('.prev').disabled = false;
    document.querySelector('.next').disabled = false;
}

// Render slides and thumbnails
function renderSlides(slide) {
    console.log("Rendering slide...");
    const slideshow = document.getElementById('slideshow');
    const thumbnails = document.getElementById('thumbnails');

    // Check if slideshow and thumbnails exist
    if (!slideshow || !thumbnails) {
        console.error("Slideshow or thumbnails container not found.");
        return;
    }

    // Clear existing content
    slideshow.innerHTML = '';
    thumbnails.innerHTML = ''; // Clear existing thumbnails

    // Log the slide to check its structure
    console.log("Current Slide:", slide);

    // Check if the slide has the expected structure
    if (!slide || !slide.images || !slide.text) {
        console.error("Slide is undefined or does not have images or text property.");
        return;
    }

    const imageOrder = [
        { url: slide.images.hook_image.url, text: slide.images.hook_image.overlay },
        { url: slide.images.filler1_image.url, text: slide.images.filler1_image.overlay },
        { url: slide.images.filler2_image.url, text: slide.images.filler2_image.overlay },
        { url: slide.images.filler3_image.url, text: slide.images.filler3_image.overlay },
        { url: slide.images.bait_image.url, text: slide.images.bait_image.overlay },
        { url: slide.images.cta_image.url ,text: slide.images.cta_image.overlay }
    ];

    // Add the images and their corresponding CTAs to the slideshow in the specified order
    imageOrder.forEach((item, idx) => {
        slideshow.innerHTML += `
            <div class="slide" style="display: ${idx === 0 ? 'block' : 'none'};">
                <img src="${item.url}" alt="Slide Image ${idx + 1}">
                <div class="slide-text">
                    ${item.text}
                </div>
            </div>
        `;

        // Add thumbnail for each image
        thumbnails.innerHTML += `
            <div class="thumbnail" onclick="displaySlide(${idx})">
                <img src="${item.url}" alt="Thumbnail ${idx + 1}">
            </div>
        `;
    });
}

// Display the selected slide
function displaySlide(index) {
    // Hide all slides
    const allSlides = document.querySelectorAll('.slide');
    allSlides.forEach((slide) => {
        slide.style.display = 'none';
    });

    // Show the selected slide
    if (allSlides[index]) {
        allSlides[index].style.display = 'block';
    }

    
    currentSlide = index;
}


function changeSlide(direction) {
    currentSlide += direction;
    if (currentSlide < 0) {
        currentSlide = slides.length - 1;
    } else if (currentSlide >= slides.length) {
        currentSlide = 0;
    }

    displaySlide(currentSlide);
}
// (self.webpackChunk_N_E = self.webpackChunk_N_E || []).push([
//     [4166], {
//         86702: function(e, t, n) {
//             Promise.resolve().then(n.bind(n, 90058))
//         },
//         90058: function(e, t, n) {
//             "use strict";
//             n.r(t), n.d(t, {
//                 default: function() {
//                     return tm
//                 }
//             });
//             var o, a, r, i, s, l, c = n(57437),
//                 d = n(87138),
//                 h = n(2265),
//                 u = n(16463),
//                 f = n(22916),
//                 m = n(9533),
//                 p = n(99265),
//                 g = n(50495),
//                 y = n(83102),
//                 w = n(46294),
//                 b = n(8400),
//                 x = n(27359),
//                 v = n(42555),
//                 k = n(74192);
//             let N = [{
//                 value: "9:16",
//                 label: "9:16",
//                 icon: b.Z
//             }, {
//                 value: "3:4",
//                 label: "3:4",
//                 icon: x.Z
//             }, {
//                 value: "1:1",
//                 label: "1:1",
//                 icon: v.Z
//             }];

//             function I(e) {
//                 let {
//                     disabled: t = !1
//                 } = e, {
//                     currentSlideshow: n,
//                     setCurrentSlideshow: o
//                 } = (0, k.h)();
//                 return (0, c.jsxs)(w.Ph, {
//                     value: (null == n ? void 0 : n.aspect_ratio) || "9:16",
//                     onValueChange: e => {
//                         n && o({
//                             ...n,
//                             aspect_ratio: e
//                         })
//                     },
//                     disabled: t,
//                     children: [(0, c.jsx)(w.i4, {
//                         className: "w-[100px] bg-white border-gray-200",
//                         children: (0, c.jsx)(w.ki, {})
//                     }), (0, c.jsx)(w.Bw, {
//                         children: N.map(e => (0, c.jsx)(w.Ql, {
//                             value: e.value,
//                             className: "py-2",
//                             children: (0, c.jsxs)("div", {
//                                 className: "flex items-center",
//                                 children: [(0, c.jsx)(e.icon, {
//                                     className: "mr-2 h-4 w-4"
//                                 }), (0, c.jsx)("span", {
//                                     children: e.label
//                                 })]
//                             })
//                         }, e.value))
//                     })]
//                 })
//             }
//             var T = n(90837);
//             let E = {
//                 english: "English \uD83C\uDF0E",
//                 spanish: "Spanish \uD83C\uDDEA\uD83C\uDDF8",
//                 hindi: "Hindi \uD83C\uDDEE\uD83C\uDDF3",
//                 arabic: "Arabic \uD83C\uDDF8\uD83C\uDDE6",
//                 portuguese: "Portuguese \uD83C\uDDF5\uD83C\uDDF9",
//                 indonesian: "Indonesian \uD83C\uDDEE\uD83C\uDDE9",
//                 french: "French \uD83C\uDDEB\uD83C\uDDF7",
//                 japanese: "Japanese \uD83C\uDDEF\uD83C\uDDF5",
//                 german: "German \uD83C\uDDE9\uD83C\uDDEA",
//                 korean: "Korean \uD83C\uDDF0\uD83C\uDDF7",
//                 turkish: "Turkish \uD83C\uDDF9\uD83C\uDDF7",
//                 italian: "Italian \uD83C\uDDEE\uD83C\uDDF9",
//                 thai: "Thai \uD83C\uDDF9\uD83C\uDDED"
//             };

//             function S(e) {
//                 let {
//                     disabled: t = !1,
//                     selectedLanguages: n,
//                     onLanguagesChange: o
//                 } = e, a = e => {
//                     o(n.includes(e) ? n.filter(t => t !== e) : [...n, e])
//                 };
//                 return (0, c.jsx)("div", {
//                     className: "flex flex-wrap gap-2",
//                     children: Object.keys(E).map(e => (0, c.jsx)(g.z, {
//                         onClick: () => a(e),
//                         disabled: t || 1 === n.length && n.includes(e),
//                         variant: n.includes(e) ? "default" : "outline",
//                         className: "py-2 px-4 ".concat(n.includes(e) ? "bg-pink-600 hover:bg-pink-700 text-white" : ""),
//                         children: E[e]
//                     }, e))
//                 })
//             }
//             var j = n(68954),
//                 C = n(35931),
//                 M = n(6569),
//                 A = n(18604),
//                 O = n(70518),
//                 D = n(95268),
//                 G = e => {
//                     let {
//                         text: t,
//                         backgroundColor: n = "#fff",
//                         textColor: o = "#000",
//                         textSize: a = 17,
//                         textAlignment: r,
//                         textPosition: i
//                     } = e, s = (0, h.useRef)([]), [l, d] = (0, h.useState)([]), u = (0, h.useMemo)(() => t.replace(/<br\s*\/?>/gi, "").split("\n"), [t]), f = a / 18 * .2, m = a / 18, p = Math.round(8 * m), g = Math.round(3 * m), y = Math.round(20 * m), w = Math.round(30 * m);
//                     return (0, h.useEffect)(() => {
//                         let e = [];
//                         if (s.current) {
//                             let t = s.current.map((e, t) => {
//                                     if (e) {
//                                         var n;
//                                         let o = null === (n = e.parentElement) || void 0 === n ? void 0 : n.getBoundingClientRect(),
//                                             a = e.getBoundingClientRect();
//                                         return {
//                                             width: e.offsetWidth,
//                                             top: e.offsetTop,
//                                             left: a.left - ((null == o ? void 0 : o.left) || 0),
//                                             height: e.offsetHeight,
//                                             isEmpty: "" === u[t].trim()
//                                         }
//                                     }
//                                     return {
//                                         width: 0,
//                                         top: 0,
//                                         left: 0,
//                                         height: 0,
//                                         isEmpty: !0
//                                     }
//                                 }),
//                                 n = [],
//                                 o = 0,
//                                 a = (t, n) => {
//                                     let a = Math.max(...t.map(e => e.width)),
//                                         r = t.reduce((e, t) => e + t.height, 0),
//                                         i = Math.min(...t.map(e => e.left)),
//                                         s = o;
//                                     e.push({
//                                         width: a,
//                                         top: s - g,
//                                         left: i,
//                                         height: r + 2 * g,
//                                         isVisible: !0
//                                     }), o = s + r
//                                 };
//                             for (let e = 0; e < t.length; e++) {
//                                 let r = t[e];
//                                 if (r.isEmpty) {
//                                     n.length > 0 && (a(n, !1), n = []), o += r.height;
//                                     continue
//                                 }
//                                 if (0 === n.length) n.push(r);
//                                 else {
//                                     let e = n[n.length - 1],
//                                         t = r.width - e.width;
//                                     t < 0 && Math.abs(t) <= y || t >= 0 && t <= w ? n.push(r) : (a(n, !1), n = [r])
//                                 }
//                                 e === t.length - 1 && n.length > 0 && a(n, !0)
//                             }
//                             d(e)
//                         }
//                     }, [t, u, m, g, y, w]), (0, c.jsxs)("div", {
//                         style: {
//                             position: "relative",
//                             filter: "url('#goo-text')"
//                         },
//                         children: [l.map((e, t) => (0, c.jsx)("div", {
//                             style: {
//                                 position: "absolute",
//                                 top: "".concat(e.top, "px"),
//                                 left: "".concat(e.left, "px"),
//                                 width: "".concat(e.width, "px"),
//                                 height: "".concat(e.height, "px"),
//                                 backgroundColor: e.isVisible ? n : "transparent",
//                                 zIndex: 0,
//                                 borderRadius: "".concat(Math.max(1, Math.round(m)), "px")
//                             }
//                         }, "bg-".concat(t))), u.map((e, t) => (0, c.jsx)("div", {
//                             style: {
//                                 display: "block",
//                                 margin: "0px",
//                                 position: "relative",
//                                 zIndex: u.length - t,
//                                 lineHeight: f
//                             },
//                             children: (0, c.jsx)("span", {
//                                 ref: e => {
//                                     s.current[t] = e
//                                 },
//                                 style: {
//                                     fontFamily: "Proxima Nova",
//                                     color: o,
//                                     backgroundColor: "transparent",
//                                     padding: "".concat(p, "px ").concat(p, "px"),
//                                     fontSize: a,
//                                     whiteSpace: "pre-wrap",
//                                     wordBreak: "break-word",
//                                     display: "inline-block"
//                                 },
//                                 children: e || "\xa0"
//                             })
//                         }, t)), (0, c.jsx)("svg", {
//                             xmlns: "http://www.w3.org/2000/svg",
//                             version: "1.1",
//                             style: {
//                                 position: "absolute",
//                                 width: 0,
//                                 height: 0
//                             },
//                             children: (0, c.jsxs)("defs", {
//                                 children: [(0, c.jsxs)("filter", {
//                                     id: "shadowed-goo",
//                                     children: [(0, c.jsx)("feGaussianBlur", {
//                                         in: "SourceGraphic",
//                                         result: "blur",
//                                         stdDeviation: Math.max(5 * m, 1)
//                                     }), (0, c.jsx)("feColorMatrix", {
//                                         in: "blur",
//                                         mode: "matrix",
//                                         values: " 1 0 0 0 0   0 1 0 0 0   0 0 1 0 0   0 0 0 10 -5",
//                                         result: "goo"
//                                     }), (0, c.jsx)("feGaussianBlur", {
//                                         in: "goo",
//                                         stdDeviation: Math.max(1 * m, .5),
//                                         result: "shadow"
//                                     }), (0, c.jsx)("feColorMatrix", {
//                                         in: "shadow",
//                                         mode: "matrix",
//                                         values: " 0 0 0 0 0   0 0 0 0 0   0 0 0 0 0   0 0 0 1 -0.2",
//                                         result: "shadow"
//                                     }), (0, c.jsx)("feOffset", {
//                                         in: "shadow",
//                                         dx: Math.max(1 * m, .5),
//                                         dy: Math.max(1 * m, .5),
//                                         result: "shadow"
//                                     }), (0, c.jsx)("feBlend", {
//                                         in2: "shadow",
//                                         in: "goo",
//                                         result: "goo"
//                                     }), (0, c.jsx)("feBlend", {
//                                         in2: "goo",
//                                         in: "SourceGraphic",
//                                         result: "mix"
//                                     })]
//                                 }), (0, c.jsxs)("filter", {
//                                     id: "goo-text",
//                                     children: [(0, c.jsx)("feGaussianBlur", {
//                                         in: "SourceGraphic",
//                                         stdDeviation: Math.max(2 * m, 1),
//                                         result: "blur"
//                                     }), (0, c.jsx)("feColorMatrix", {
//                                         in: "blur",
//                                         mode: "matrix",
//                                         values: " 1 0 0 0 0   0 1 0 0 0   0 0 1 0 0   0 0 0 10 -5",
//                                         result: "goo"
//                                     }), (0, c.jsx)("feComposite", {
//                                         in: "SourceGraphic",
//                                         in2: "goo",
//                                         operator: "atop"
//                                     })]
//                                 })]
//                             })
//                         })]
//                     })
//                 },
//                 R = e => {
//                     let {
//                         text: t,
//                         highlightColor: n = "#fff",
//                         textColor: o = "#000",
//                         textSize: a = 17,
//                         textAlignment: r,
//                         textPosition: i
//                     } = e, s = a / 18 * .2, l = a / 18, d = t.replace(/<br\s*\/?>/gi, "").split("\n");
//                     return (0, c.jsxs)("div", {
//                         style: {
//                             position: "relative"
//                         },
//                         children: [d.map((e, t) => (0, c.jsx)("div", {
//                             style: {
//                                 display: "block",
//                                 margin: "0px",
//                                 position: "relative",
//                                 lineHeight: s,
//                                 filter: "url('#sharp-outline')"
//                             },
//                             children: (0, c.jsx)("span", {
//                                 style: {
//                                     fontFamily: "Proxima Nova",
//                                     color: o,
//                                     fontSize: a,
//                                     whiteSpace: "pre-wrap",
//                                     wordBreak: "break-word",
//                                     display: "inline-block",
//                                     padding: "2px",
//                                     marginBottom: "12px"
//                                 },
//                                 children: e || "\xa0"
//                             })
//                         }, t)), (0, c.jsx)("svg", {
//                             xmlns: "http://www.w3.org/2000/svg",
//                             version: "1.1",
//                             style: {
//                                 position: "absolute",
//                                 width: 0,
//                                 height: 0
//                             },
//                             children: (0, c.jsx)("defs", {
//                                 children: (0, c.jsxs)("filter", {
//                                     id: "sharp-outline",
//                                     children: [(0, c.jsx)("feMorphology", {
//                                         operator: "dilate",
//                                         radius: Math.max(1, 2 * l),
//                                         in: "SourceAlpha",
//                                         result: "expanded"
//                                     }), (0, c.jsx)("feFlood", {
//                                         floodColor: n,
//                                         result: "color"
//                                     }), (0, c.jsx)("feComposite", {
//                                         in: "color",
//                                         in2: "expanded",
//                                         operator: "in",
//                                         result: "border"
//                                     }), (0, c.jsx)("feComposite", {
//                                         in: "SourceGraphic",
//                                         in2: "border",
//                                         operator: "over"
//                                     })]
//                                 })
//                             })
//                         })]
//                     })
//                 },
//                 _ = e => {
//                     let {
//                         text: t,
//                         textColor: n = "#fff",
//                         textSize: o = 17,
//                         textAlignment: a,
//                         textPosition: r
//                     } = e, i = t.replace(/<br\s*\/?>/gi, "").split("\n"), s = o / 17 * .3;
//                     return (0, c.jsx)(c.Fragment, {
//                         children: i.map((e, t) => (0, c.jsx)("div", {
//                             style: {
//                                 display: "block",
//                                 margin: "0px",
//                                 position: "relative",
//                                 zIndex: i.length - t,
//                                 lineHeight: s
//                             },
//                             children: (0, c.jsx)("span", {
//                                 style: {
//                                     fontFamily: "Proxima Nova",
//                                     color: n,
//                                     backgroundColor: "transparent",
//                                     padding: "8px 6px",
//                                     fontSize: "".concat(o, "px"),
//                                     whiteSpace: "pre-wrap",
//                                     wordBreak: "break-word",
//                                     display: "inline-block",
//                                     textAlign: a
//                                 },
//                                 children: e || "\xa0"
//                             })
//                         }, t))
//                     })
//                 },
//                 P = n(48479),
//                 L = n(3274),
//                 F = n(56372);
//             let H = h.memo(e => {
//                     let {
//                         id: t,
//                         content: n,
//                         format: o,
//                         containerSize: a,
//                         onSizeUpdate: r
//                     } = e, {
//                         attributes: i,
//                         listeners: s,
//                         setNodeRef: l
//                     } = (0, P.O1)({
//                         id: t
//                     }), d = (0, h.useRef)(null), [u, f] = (0, h.useState)(!1), [m, p] = (0, h.useState)({
//                         width: 0,
//                         height: 0
//                     });
//                     (0, h.useEffect)(() => {
//                         if (d.current) {
//                             let {
//                                 width: e,
//                                 height: n
//                             } = d.current.getBoundingClientRect();
//                             p({
//                                 width: e,
//                                 height: n
//                             }), r(t, {
//                                 width: e,
//                                 height: n
//                             })
//                         }
//                     }, [n, t, r]);
//                     let g = (0, h.useCallback)(() => {
//                             if (void 0 !== o.pos_x || void 0 !== o.pos_y) {
//                                 let e = {
//                                         x: .05 * a.width,
//                                         y: .05 * a.height
//                                     },
//                                     t = e.x + m.width / 2,
//                                     n = a.width - e.x - m.width / 2,
//                                     r = e.y + m.height / 2,
//                                     i = a.height - e.y - m.height / 2,
//                                     s = void 0 !== o.pos_x ? Number(o.pos_x) : 0,
//                                     l = void 0 !== o.pos_y ? Number(o.pos_y) : 0,
//                                     c = s + a.width / 2,
//                                     d = l + a.height / 2,
//                                     h = Math.max(t, Math.min(n, c)) / a.width * 100,
//                                     u = Math.max(r, Math.min(i, d)) / a.height * 100,
//                                     f = o.rotation ? "rotate(".concat(o.rotation, "deg)") : "none";
//                                 return {
//                                     top: "".concat(u, "%"),
//                                     left: "".concat(h, "%"),
//                                     transform: f
//                                 }
//                             }
//                             let e = (e => {
//                                     let [t, n] = e.split("-"), o = a.width, r = a.height, i = {
//                                         x: .05 * o,
//                                         y: .05 * r
//                                     }, s = i.x + m.width / 2, l = o - i.x - m.width / 2, c = i.y + m.height / 2, d = r - i.y - m.height / 2, h = 0, u = 0;
//                                     switch (n) {
//                                         case "left":
//                                             h = s - o / 2;
//                                             break;
//                                         case "right":
//                                             h = l - o / 2;
//                                             break;
//                                         case "center":
//                                             h = 0
//                                     }
//                                     switch (t) {
//                                         case "top":
//                                             u = c - r / 2;
//                                             break;
//                                         case "bottom":
//                                             u = d - r / 2;
//                                             break;
//                                         case "center":
//                                             u = 0
//                                     }
//                                     return {
//                                         x: h,
//                                         y: u
//                                     }
//                                 })(o.position || "center-center"),
//                                 t = (e.x + a.width / 2) / a.width * 100,
//                                 n = (e.y + a.height / 2) / a.height * 100,
//                                 r = o.rotation ? "rotate(".concat(o.rotation, "deg)") : "none";
//                             return {
//                                 top: "".concat(n, "%"),
//                                 left: "".concat(t, "%"),
//                                 transform: r
//                             }
//                         }, [o, a, m]),
//                         y = (0, h.useMemo)(() => {
//                             let e = g();
//                             return {
//                                 position: "absolute",
//                                 ...e,
//                                 cursor: u ? "grabbing" : "grab",
//                                 width: "max-content",
//                                 maxWidth: "none",
//                                 overflow: "visible",
//                                 textAlign: o.alignment || "left",
//                                 opacity: o.opacity || 1,
//                                 boxShadow: o.boxShadow || "none",
//                                 border: o.border || "none",
//                                 padding: o.padding || "0",
//                                 margin: o.margin || "0",
//                                 zIndex: o.zIndex || 1,
//                                 display: "inline-block",
//                                 whiteSpace: "pre",
//                                 wordBreak: "keep-all",
//                                 wordWrap: "normal",
//                                 overflowWrap: "normal",
//                                 flexShrink: 0,
//                                 flexGrow: 0,
//                                 transform: "translate(-50%, -50%) ".concat("none" !== e.transform ? e.transform : "")
//                             }
//                         }, [u, o, g]);
//                     return "image" === o.contentType && "src" in n ? (0, c.jsx)("img", {
//                         ref: e => {
//                             l(e), d.current = e
//                         },
//                         src: n.src || "",
//                         alt: "Slide content",
//                         style: y,
//                         ...s,
//                         ...i
//                     }) : "text" in n ? (0, c.jsx)("div", {
//                         ref: e => {
//                             l(e), d.current = e
//                         },
//                         style: {
//                             ...y,
//                             width: "max-content"
//                         },
//                         ...s,
//                         ...i,
//                         children: "background" === o.textStyle ? (0, c.jsx)(G, {
//                             text: n.text || "",
//                             backgroundColor: o.backgroundColor || "#fff",
//                             textColor: o.textColor || "#000",
//                             textSize: o.size || 16,
//                             textAlignment: o.alignment || "left"
//                         }) : "highlight" === o.textStyle ? (0, c.jsx)(R, {
//                             text: n.text || "",
//                             highlightColor: o.highlightColor || "#ffff00",
//                             textColor: o.textColor || "#000",
//                             textSize: o.size || 16,
//                             textAlignment: o.alignment || "left"
//                         }) : (0, c.jsx)(_, {
//                             text: n.text || "",
//                             textColor: o.textColor || "#000",
//                             textSize: o.size || 16,
//                             textAlignment: o.alignment || "left"
//                         })
//                     }) : null
//                 }),
//                 U = (0, h.forwardRef)((e, t) => {
//                     var n, o;
//                     let {
//                         slide: a = {},
//                         slideshow: r = {}
//                     } = e, {
//                         isGenerating: i,
//                         slideshowProgressMessage: s
//                     } = (0, F.r)(), l = (0, h.useRef)({}), [d, u] = (0, h.useState)({
//                         width: 250,
//                         height: 445
//                     }), f = (0, h.useRef)(null);
//                     (0, h.useImperativeHandle)(t, () => f.current);
//                     let m = (0, h.useCallback)(() => {
//                         let e, t;
//                         switch ((null == r ? void 0 : r.aspect_ratio) || "4:3") {
//                             case "9:16":
//                             default:
//                                 t = 16 / 9 * (e = 250);
//                                 break;
//                             case "3:4":
//                                 t = 4 / 3 * (e = 250);
//                                 break;
//                             case "1:1":
//                                 t = e = 250
//                         }
//                         u({
//                             width: e,
//                             height: t
//                         })
//                     }, [null == r ? void 0 : r.aspect_ratio]);
//                     (0, h.useEffect)(() => {
//                         m()
//                     }, [m]);
//                     let p = (0, h.useCallback)((e, t) => {
//                             l.current[e] = t
//                         }, []),
//                         g = (0, h.useMemo)(() => ({
//                             ...(null == r ? void 0 : r.global_format) || {},
//                             ...(null == a ? void 0 : a.format) || {}
//                         }), [r, a]);
//                     return (0, c.jsx)(P.LB, {
//                         children: (0, c.jsx)("div", {
//                             ref: f,
//                             style: {
//                                 width: d.width,
//                                 height: d.height,
//                                 position: "relative",
//                                 margin: "0 auto",
//                                 overflow: "hidden",
//                                 backgroundColor: (null == a ? void 0 : a.backgroundColor) || (null == g ? void 0 : g.backgroundColor) || "#fff"
//                             },
//                             children: i ? (0, c.jsxs)("div", {
//                                 className: "flex flex-col justify-center items-center h-full w-full",
//                                 children: [(0, c.jsx)(L.Z, {
//                                     className: "animate-spin",
//                                     size: 24,
//                                     color: "black"
//                                 }), (0, c.jsx)("p", {
//                                     className: "text-xs font-semibold mt-2",
//                                     children: s
//                                 })]
//                             }) : (0, c.jsxs)(c.Fragment, {
//                                 children: [(null == a ? void 0 : a.backgroundImageSrc) && (0, c.jsx)("img", {
//                                     src: a.backgroundImageSrc,
//                                     alt: "Slide background",
//                                     style: {
//                                         width: "100%",
//                                         height: "100%",
//                                         objectFit: "cover",
//                                         position: "absolute",
//                                         top: 0,
//                                         left: 0
//                                     }
//                                 }), null == a ? void 0 : null === (n = a.textContent) || void 0 === n ? void 0 : n.map((e, t) => (0, c.jsx)(H, {
//                                     id: "text-".concat(t),
//                                     content: e || {},
//                                     format: {
//                                         ...g,
//                                         ...(null == e ? void 0 : e.format) || {},
//                                         contentType: "text"
//                                     },
//                                     containerSize: d,
//                                     onSizeUpdate: p
//                                 }, "text-".concat(t))), null == a ? void 0 : null === (o = a.imageContent) || void 0 === o ? void 0 : o.map((e, t) => (0, c.jsx)(H, {
//                                     id: "image-".concat(t),
//                                     content: e || {},
//                                     format: {
//                                         ...g,
//                                         ...(null == e ? void 0 : e.format) || {},
//                                         contentType: "image"
//                                     },
//                                     containerSize: d,
//                                     onSizeUpdate: p
//                                 }, "image-".concat(t)))]
//                             })
//                         })
//                     })
//                 });
//             H.displayName = "DraggableContent", U.displayName = "SlideShowWindow";
//             var B = h.memo(U),
//                 q = n(36639),
//                 z = n.n(q),
//                 W = n(87170),
//                 Z = n(39315),
//                 Y = n.n(Z),
//                 J = n(91714),
//                 V = n(91825),
//                 Q = n(40121),
//                 K = n(66706),
//                 X = n(52058);
//             let $ = e => {
//                 let {
//                     slides: t,
//                     currentSlide: n,
//                     setIsRegenerating: o,
//                     setSlideShowItems: a,
//                     currentSlideshow: r,
//                     setCurrentSlideshow: i,
//                     updateUserCredits: s
//                 } = e, l = async () => {
//                     if (!t[n].textContent) return;
//                     let e = "Using the same tone of voice and writing style. \n                    Create a different variation for this sentence. \n                    Try to match the same structure as the original sentence. \n                    Do not use too much slang or abbreviations, only 1 slang word OR 1 abbreviation per sentence.\n                    ONLY return the sentence: \n                    ".concat(t[n].textContent[0].text, "\n                    ");
//                     o(e => ({
//                         ...e,
//                         text: !0
//                     }));
//                     try {
//                         let o = await fetch("/api/slideshow/regenerate", {
//                             method: "POST",
//                             headers: {
//                                 "Content-Type": "application/json"
//                             },
//                             body: JSON.stringify({
//                                 text: e
//                             })
//                         });
//                         if (!o.ok) throw Error("Failed to regenerate text");
//                         let l = await o.json();
//                         await s(X.configuration.credits.text);
//                         let c = l.text,
//                             d = [...t];
//                         d[n] = {
//                             ...d[n],
//                             textContent: [{
//                                 ...d[n].textContent[0],
//                                 text: c
//                             }]
//                         }, a(d), r && i({
//                             ...r,
//                             slides: d
//                         })
//                     } catch (e) {
//                         console.error("Error regenerating text:", e), alert("Failed to regenerate text. Please try again.")
//                     } finally {
//                         o(e => ({
//                             ...e,
//                             text: !1
//                         }))
//                     }
//                 }, c = async () => {
//                     if (t[n]) {
//                         o(e => ({
//                             ...e,
//                             image: !0
//                         }));
//                         try {
//                             await Promise.reject("Not implemented")
//                         } catch (e) {
//                             console.error("Error regenerating image:", e), alert("Failed to regenerate image. Please try again.")
//                         } finally {
//                             o(e => ({
//                                 ...e,
//                                 image: !1
//                             }))
//                         }
//                     }
//                 }, d = async () => {
//                     if (t[n]) {
//                         o(e => ({
//                             ...e,
//                             both: !0
//                         }));
//                         try {
//                             await Promise.all([l(), c()])
//                         } catch (e) {
//                             console.error("Error regenerating slide:", e), alert("Failed to regenerate slide. Please try again.")
//                         } finally {
//                             o(e => ({
//                                 ...e,
//                                 both: !1
//                             }))
//                         }
//                     }
//                 };
//                 return {
//                     handleRegenerateSlideText: l,
//                     handleRegenerateSlideImage: c,
//                     handleRegenerateSlide: d
//                 }
//             };
//             var ee = n(64461),
//                 et = n(84265);
//             let en = h.memo(e => {
//                 let {
//                     slides: t,
//                     currentSlideIndex: n
//                 } = e, {
//                     setCurrentSlideIndex: o,
//                     currentSlideshow: a,
//                     setSlideShowItems: r,
//                     setCurrentSlideshow: i
//                 } = (0, k.h)(), {
//                     userId: s,
//                     subscriptionTier: l
//                 } = (0, et.a)(), {
//                     updateCredits: d
//                 } = (0, ee.B)(), [u, f] = (0, h.useState)(n), [m, p] = (0, h.useState)("/cover.png"), g = (0, h.useRef)(null), [y, w] = (0, h.useState)({
//                     text: !1,
//                     image: !1,
//                     both: !1
//                 }), {
//                     handleRegenerateSlideText: b,
//                     handleRegenerateSlideImage: x,
//                     handleRegenerateSlide: v
//                 } = $({
//                     slides: t,
//                     currentSlide: u,
//                     setIsRegenerating: w,
//                     setSlideShowItems: r,
//                     currentSlideshow: a,
//                     setCurrentSlideshow: i,
//                     updateUserCredits: async e => {
//                         await d(e, s, l)
//                     }
//                 }), N = (0, h.useRef)(), [I, T] = (0, h.useState)(!1), [E, S] = (0, h.useState)(!1);
//                 (0, h.useEffect)(() => ((async () => {
//                     try {
//                         N.current = new J.C;
//                         let e = "https://unpkg.com/@ffmpeg/core@0.12.2/dist/umd";
//                         await N.current.load({
//                             coreURL: await (0, V.Wn)("".concat(e, "/ffmpeg-core.js"), "text/javascript"),
//                             wasmURL: await (0, V.Wn)("".concat(e, "/ffmpeg-core.wasm"), "application/wasm")
//                         }), S(!0)
//                     } catch (e) {
//                         console.error("Error loading FFmpeg:", e)
//                     }
//                 })(), () => {
//                     N.current = void 0, S(!1)
//                 }), []);
//                 let j = e => {
//                         let t = e.split(",")[1],
//                             n = window.atob(t),
//                             o = n.length,
//                             a = new Uint8Array(o);
//                         for (let e = 0; e < o; e++) a[e] = n.charCodeAt(e);
//                         return a
//                     },
//                     C = (0, h.useCallback)(async () => {
//                         if (!E || !N.current) {
//                             alert("Video processing is not ready yet. Please wait.");
//                             return
//                         }
//                         try {
//                             T(!0);
//                             let e = N.current;
//                             for (let n = 0; n < t.length; n++) {
//                                 f(n), await new Promise(e => setTimeout(e, 100));
//                                 let t = g.current;
//                                 if (t) {
//                                     let o = 2 * t.offsetWidth,
//                                         a = 2 * t.offsetHeight,
//                                         r = {
//                                             transform: "scale(".concat(2, ")"),
//                                             transformOrigin: "top left",
//                                             width: "".concat(t.offsetWidth, "px"),
//                                             height: "".concat(t.offsetHeight, "px")
//                                         },
//                                         i = await z().toPng(t, {
//                                             width: o,
//                                             height: a,
//                                             style: r
//                                         }),
//                                         s = j(i);
//                                     await e.writeFile("frame_".concat(n, ".png"), s)
//                                 }
//                             }
//                             let n = "";
//                             for (let e = 0; e < t.length; e++)
//                                 for (let t = 0; t < 135; t++) n += "file 'frame_".concat(e, ".png'\nduration 0.0333333333\n");
//                             n += "file 'frame_".concat(t.length - 1, ".png'"), await e.writeFile("input.txt", new TextEncoder().encode(n)), await e.exec(["-f", "concat", "-safe", "0", "-i", "input.txt", "-vsync", "vfr", "-c:v", "libx264", "-pix_fmt", "yuv420p", "-preset", "ultrafast", "-r", "30", "output.mp4"]);
//                             let o = await e.readFile("output.mp4"),
//                                 a = new Blob([o], {
//                                     type: "video/mp4"
//                                 }),
//                                 r = URL.createObjectURL(a),
//                                 i = document.createElement("a");
//                             i.href = r, i.download = "slideshow.mp4", i.click(), URL.revokeObjectURL(r);
//                             for (let n = 0; n < t.length; n++) await e.deleteFile("frame_".concat(n, ".png"));
//                             await e.deleteFile("input.txt"), await e.deleteFile("output.mp4"), T(!1)
//                         } catch (e) {
//                             console.error("Error creating video:", e), T(!1)
//                         }
//                     }, [t, E, f]),
//                     O = (0, h.useCallback)(e => {
//                         f(e), o(e)
//                     }, [o]);
//                 (0, h.useEffect)(() => {
//                     f(n)
//                 }, [n]), (0, h.useEffect)(() => {
//                     var e;
//                     let n = null === (e = t[u]) || void 0 === e ? void 0 : e.backgroundImageSrc;
//                     if (n instanceof File) {
//                         let e = URL.createObjectURL(n);
//                         return p(e), () => URL.revokeObjectURL(e)
//                     }
//                     "string" == typeof n && "" !== n ? p(n) : p("/cover.png")
//                 }, [u, t]);
//                 let D = (0, h.useMemo)(() => ({
//                         slide: t[u],
//                         slideshow: null != a ? a : null
//                     }), [t, u, a]),
//                     G = (0, h.useCallback)(async () => {
//                         let e = new(Y());
//                         for (let n = 0; n < t.length; n++) {
//                             f(n), await new Promise(e => setTimeout(e, 500));
//                             let t = g.current;
//                             if (t) {
//                                 let o = 3 * t.offsetWidth,
//                                     a = 3 * t.offsetHeight,
//                                     r = {
//                                         transform: "scale(".concat(3, ")"),
//                                         transformOrigin: "top left",
//                                         width: "".concat(t.offsetWidth, "px"),
//                                         height: "".concat(t.offsetHeight, "px")
//                                     },
//                                     i = await z().toPng(t, {
//                                         width: o,
//                                         height: a,
//                                         style: r
//                                     }),
//                                     s = "slide_".concat(n + 1, ".png");
//                                 e.file(s, i.split(",")[1], {
//                                     base64: !0
//                                 })
//                             }
//                         }
//                         e.generateAsync({
//                             type: "blob"
//                         }).then(e => {
//                             (0, W.saveAs)(e, "slides.zip")
//                         })
//                     }, [t]);
//                 return (0, c.jsxs)("div", {
//                     className: "flex flex-col w-full h-full bg-gray-100 p-8",
//                     children: [(0, c.jsxs)("div", {
//                         className: "flex justify-between mb-6",
//                         children: [(0, c.jsxs)("button", {
//                             className: "flex items-center gap-2 px-4 py-2 bg-pink-600 hover:bg-pink-500 text-white text-sm rounded-lg shadow-sm transition-all ".concat(I || !E ? "opacity-50 cursor-not-allowed" : ""),
//                             onClick: C,
//                             disabled: I || !E,
//                             children: [(0, c.jsx)(Q.Z, {
//                                 size: 18
//                             }), (0, c.jsx)("span", {
//                                 className: "font-medium",
//                                 children: "Export as Video"
//                             })]
//                         }), (0, c.jsxs)("button", {
//                             className: "flex items-center gap-2 px-4 py-2 bg-pink-600 hover:bg-pink-500 text-white text-sm rounded-lg shadow-sm transition-all",
//                             onClick: G,
//                             children: [(0, c.jsx)(A.Z, {
//                                 size: 18
//                             }), (0, c.jsx)("span", {
//                                 className: "font-medium",
//                                 children: "Export Slideshow"
//                             })]
//                         })]
//                     }), (0, c.jsxs)("div", {
//                         className: "flex flex-col items-center",
//                         children: [(0, c.jsx)("div", {
//                             className: "w-[250px] h-full mb-4",
//                             children: (0, c.jsx)(B, {
//                                 ref: g,
//                                 ...D
//                             })
//                         }), t.length > 0 && (0, c.jsxs)("div", {
//                             className: "w-full",
//                             children: [(0, c.jsx)("div", {
//                                 className: "flex items-center gap-3 overflow-x-auto w-full py-4 px-2 mb-4",
//                                 children: t.map((e, t) => (0, c.jsxs)("div", {
//                                     onClick: () => O(t),
//                                     className: "relative w-24 h-28 rounded-lg cursor-pointer transition-all hover:shadow-md ".concat(t === u ? "ring-2 ring-[#CD3B6D] ring-offset-2" : "hover:ring-2 hover:ring-gray-200 hover:ring-offset-2"),
//                                     children: [(0, c.jsx)("img", {
//                                         src: e.backgroundImageSrc || "/cover.png",
//                                         alt: "Slide ".concat(t + 1),
//                                         className: "w-full h-full object-cover rounded-lg"
//                                     }), (0, c.jsx)("div", {
//                                         className: "absolute bottom-1 right-1 bg-black/60 text-white text-xs px-1.5 py-0.5 rounded-md",
//                                         children: t + 1
//                                     })]
//                                 }, t))
//                             }), (0, c.jsx)("div", {
//                                 className: "flex gap-4 justify-center",
//                                 children: (0, c.jsxs)("button", {
//                                     onClick: b,
//                                     disabled: y.text,
//                                     className: "group flex items-center gap-3 px-6 py-3 border border-gray-300 hover:border-[#CD3B6D] hover:bg-gradient-to-r from-pink-50 to-white text-gray-700 hover:text-[#CD3B6D] rounded-lg shadow-md hover:shadow-lg transition-transform transform hover:scale-105 \n      ".concat(y.text ? "opacity-50 cursor-not-allowed" : ""),
//                                     children: [y.text ? (0, c.jsx)(K.Z, {
//                                         size: 20,
//                                         className: "animate-spin text-[#CD3B6D]"
//                                     }) : (0, c.jsx)(M.Z, {
//                                         size: 20,
//                                         className: "text-gray-400 group-hover:text-[#CD3B6D]"
//                                     }), (0, c.jsx)("span", {
//                                         className: "font-semibold text-sm",
//                                         children: y.text ? "Regenerating..." : "Regenerate Text"
//                                     })]
//                                 })
//                             })]
//                         })]
//                     })]
//                 })
//             });
//             en.displayName = "SlideShowPreview";
//             var eo = n(67368),
//                 ea = n(85303);
//             let er = (0, eo.JV)({
//                     compatibility: "strict",
//                     apiKey: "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"
//                 }),
//                 ei = async (e, t) => {
//                     try {
//                         let n = "ONLY returned the translated text, DO NOT return anything else. Translate the following text to ".concat(t, ': "').concat(e, '."');
//                         return (await (0, ea._4)({
//                             model: er("gpt-3.5-turbo"),
//                             prompt: n,
//                             maxTokens: 200,
//                             temperature: .7
//                         })).text
//                     } catch (e) {
//                         throw console.error("Error translating text:", e), Error("Translation failed.")
//                     }
//                 };
//             var es = n(58184),
//                 el = e => {
//                     let {
//                         projectName: t,
//                         selectedLanguages: n
//                     } = e, {
//                         aspectRatio: o,
//                         setIsExporting: a,
//                         isExporting: r
//                     } = (0, F.r)(), {
//                         slideShowItems: i
//                     } = (0, k.h)(), s = (e, t, n) => new Promise((o, a) => {
//                         let r = new window.Image;
//                         r.crossOrigin = "anonymous", r.onload = () => {
//                             let i = document.createElement("canvas"),
//                                 s = r.width,
//                                 l = r.height;
//                             s > t && (l *= t / s, s = t), i.width = s, i.height = l;
//                             let c = i.getContext("2d");
//                             if (!c) {
//                                 a(Error("Unable to get 2D context from canvas"));
//                                 return
//                             }
//                             c.drawImage(r, 0, 0, s, l);
//                             try {
//                                 o(i.toDataURL("image/jpeg", n))
//                             } catch (t) {
//                                 console.error("Error converting canvas to data URL:", t), o(e)
//                             }
//                         }, r.onerror = () => {
//                             console.error("Failed to load image:", e), o(e)
//                         }, r.src = e
//                     }), l = () => {
//                         let e = ["awesome", "creative", "brilliant", "amazing", "incredible"],
//                             t = ["project", "slideshow", "presentation", "showcase", "display"],
//                             n = e[Math.floor(Math.random() * e.length)],
//                             o = t[Math.floor(Math.random() * t.length)];
//                         return "".concat(n, "_").concat(o)
//                     }, d = e => e.toLowerCase().replace(/\s+/g, "_"), h = async () => {
//                         a(!0);
//                         let e = new(Y()),
//                             r = t && "" !== t.trim() ? d(t) : l(),
//                             c = e.folder(r);
//                         try {
//                             for (let e of n) {
//                                 let t = null == c ? void 0 : c.folder("".concat(e, "_").concat(r));
//                                 for (let n = 0; n < i.length; n++) {
//                                     let a = i[n],
//                                         r = [];
//                                     if ("english" === e) r = a.textContent;
//                                     else try {
//                                         for (let t of a.textContent) {
//                                             let n = await ei(t.text, e);
//                                             r.push({
//                                                 ...t,
//                                                 text: n
//                                             })
//                                         }
//                                     } catch (t) {
//                                         console.error("Translation failed for slide ".concat(n + 1, " to ").concat(e, ":"), t);
//                                         continue
//                                     }
//                                     let l = {
//                                             ...a,
//                                             text: r
//                                         },
//                                         c = {};
//                                     if (a.backgroundImageSrc) {
//                                         let e;
//                                         try {
//                                             e = await s(a.backgroundImageSrc, 800, .7)
//                                         } catch (t) {
//                                             console.error("Failed to resize image for slide ".concat(n + 1, ":"), t), e = a.backgroundImageSrc
//                                         }
//                                         c = e
//                                     }
//                                     a.backgroundColor && (c = a.backgroundColor);
//                                     try {
//                                         let e = await fetch("/api/slide", {
//                                             method: "POST",
//                                             headers: {
//                                                 "Content-Type": "application/json"
//                                             },
//                                             body: JSON.stringify({
//                                                 text: l.text,
//                                                 background: c,
//                                                 aspectRatio: o
//                                             })
//                                         });
//                                         if (!e.ok) {
//                                             let t = await e.text();
//                                             console.error("Failed to generate image for slide ".concat(n + 1, ". Server response: ").concat(t));
//                                             continue
//                                         }
//                                         let a = await e.blob();
//                                         null == t || t.file("slide_".concat(n + 1, ".png"), a)
//                                     } catch (t) {
//                                         console.error("Error processing slide ".concat(n + 1, " for ").concat(e, ":"), t);
//                                         continue
//                                     }
//                                 }
//                             }
//                             let t = await e.generateAsync({
//                                 type: "blob"
//                             });
//                             (0, W.saveAs)(t, "".concat(r, "_translated_slideshows_export.zip"))
//                         } catch (e) {
//                             console.error("Error exporting slides:", e), alert("An error occurred while exporting the slides. Please check the console for more details.")
//                         } finally {
//                             a(!1)
//                         }
//                     };
//                     return (0, c.jsxs)(g.z, {
//                         className: "bg-pink-600 hover:bg-pink-700",
//                         onClick: h,
//                         disabled: r,
//                         children: [(0, c.jsx)(es.Z, {
//                             size: 16,
//                             className: "mr-2"
//                         }), r ? "Exporting..." : "Export"]
//                     })
//                 },
//                 ec = n(67135),
//                 ed = n(74421),
//                 eh = n(27071),
//                 eu = n(37440);
//             let ef = eh.zt,
//                 em = eh.fC,
//                 ep = eh.xz,
//                 eg = h.forwardRef((e, t) => {
//                     let {
//                         className: n,
//                         sideOffset: o = 4,
//                         ...a
//                     } = e;
//                     return (0, c.jsx)(eh.VY, {
//                         ref: t,
//                         sideOffset: o,
//                         className: (0, eu.cn)("z-50 overflow-hidden rounded-md border bg-popover px-3 py-1.5 text-sm text-popover-foreground shadow-md animate-in fade-in-0 zoom-in-95 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95 data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2", n),
//                         ...a
//                     })
//                 });
//             eg.displayName = eh.VY.displayName;
//             var ey = n(88539);
//             let ew = {
//                     olivia: {
//                         name: "Olivia",
//                         lora: "https://storage.googleapis.com/fal-flux-lora/ac818610740f4164997d855faae21bb6_pytorch_lora_weights.safetensors",
//                         ageGroup: "GENZ",
//                         race: "WHITE",
//                         gender: "FEMALE"
//                     },
//                     mia: {
//                         name: "Mia",
//                         lora: "https://storage.googleapis.com/fal-flux-lora/c06d7ea9cf194a8c8f0f28ef83e9d0ad_pytorch_lora_weights.safetensors",
//                         ageGroup: "GENZ",
//                         race: "ASIAN",
//                         gender: "FEMALE"
//                     },
//                     sophia: {
//                         name: "Sophia",
//                         lora: "https://storage.googleapis.com/fal-flux-lora/14e815232fac4c11ad8872b3f0a5ceeb_pytorch_lora_weights.safetensors",
//                         ageGroup: "GENZ",
//                         race: "HISPANIC",
//                         gender: "FEMALE"
//                     },
//                     sherry: {
//                         name: "Sherry",
//                         lora: "https://storage.googleapis.com/fal-flux-lora/0ec1a129c92b467890a3d57b0cb3b1df_pytorch_lora_weights.safetensors",
//                         ageGroup: "GENZ",
//                         race: "BLACK",
//                         gender: "FEMALE"
//                     },
//                     kyle: {
//                         name: "Kyle",
//                         lora: "https://storage.googleapis.com/fal-flux-lora/2752fe51ef8947bc902af98172c32156_pytorch_lora_weights.safetensors",
//                         ageGroup: "GENZ",
//                         race: "WHITE",
//                         gender: "MALE"
//                     },
//                     eric: {
//                         name: "Eric",
//                         lora: "https://storage.googleapis.com/fal-flux-lora/7a243ac6e40c4e068a36aeb1039421aa_pytorch_lora_weights.safetensors",
//                         ageGroup: "GENZ",
//                         race: "ASIAN",
//                         gender: "MALE"
//                     },
//                     manny: {
//                         name: "Manny",
//                         lora: "https://storage.googleapis.com/fal-flux-lora/df477e01518c4b7fa6c1986f573be60e_pytorch_lora_weights.safetensors",
//                         ageGroup: "GENZ",
//                         race: "HISPANIC",
//                         gender: "MALE"
//                     },
//                     mark: {
//                         name: "Mark",
//                         lora: "https://storage.googleapis.com/fal-flux-lora/eb4e2894be254dccba8b75223148b80c_pytorch_lora_weights.safetensors",
//                         ageGroup: "GENZ",
//                         race: "BLACK",
//                         gender: "MALE"
//                     },
//                     destiny: {
//                         name: "Destiny",
//                         lora: "https://storage.googleapis.com/fal-flux-lora/7faf2ddf89bb4adbb5187db5aa48ff24_pytorch_lora_weights.safetensors",
//                         ageGroup: "MILLENIAL",
//                         race: "BLACK",
//                         gender: "FEMALE"
//                     },
//                     amanda: {
//                         name: "Amanda",
//                         lora: "https://storage.googleapis.com/fal-flux-lora/5dc393b8cdec4458b0bc811c5f5366eb_pytorch_lora_weights.safetensors",
//                         ageGroup: "MILLENIAL",
//                         race: "HISPANIC",
//                         gender: "FEMALE"
//                     },
//                     anna: {
//                         name: "Anna",
//                         lora: "https://storage.googleapis.com/fal-flux-lora/3b3d20c2d9fa434281a0fec212817c49_pytorch_lora_weights.safetensors",
//                         ageGroup: "MILLENIAL",
//                         race: "WHITE",
//                         gender: "FEMALE"
//                     },
//                     christine: {
//                         name: "Christine",
//                         lora: "https://storage.googleapis.com/fal-flux-lora/491df2780f9044b586f1f1616ae8276a_pytorch_lora_weights.safetensors",
//                         ageGroup: "MILLENIAL",
//                         race: "WHITE",
//                         gender: "FEMALE"
//                     },
//                     lilly: {
//                         name: "Lilly",
//                         lora: "https://storage.googleapis.com/fal-flux-lora/f8d1936f5a1a42b09b160ad45c932b90_pytorch_lora_weights.safetensors",
//                         ageGroup: "MILLENIAL",
//                         race: "ASIAN",
//                         gender: "FEMALE"
//                     },
//                     lawrence: {
//                         name: "Lawrence",
//                         lora: "https://storage.googleapis.com/fal-flux-lora/18d4407611644e308385c0093e418edb_pytorch_lora_weights.safetensors",
//                         ageGroup: "MILLENIAL",
//                         race: "BLACK",
//                         gender: "MALE"
//                     },
//                     lucas: {
//                         name: "Lucas",
//                         lora: "https://storage.googleapis.com/fal-flux-lora/607bd1cdd01a4111a7772cea78ee8d72_pytorch_lora_weights.safetensors",
//                         ageGroup: "MILLENIAL",
//                         race: "ASIAN",
//                         gender: "MALE"
//                     },
//                     patrick: {
//                         name: "Patrick",
//                         lora: "https://storage.googleapis.com/fal-flux-lora/46523a321b304462a3e9f56de04d2197_pytorch_lora_weights.safetensors",
//                         ageGroup: "MILLENIAL",
//                         race: "WHITE",
//                         gender: "MALE"
//                     },
//                     anthony: {
//                         name: "Anthony",
//                         lora: "https://storage.googleapis.com/fal-flux-lora/9753bdf77df848cca140552cefc8171c_pytorch_lora_weights.safetensors",
//                         ageGroup: "MILLENIAL",
//                         race: "HISPANIC",
//                         gender: "MALE"
//                     },
//                     denice: {
//                         name: "Denice",
//                         lora: "https://storage.googleapis.com/fal-flux-lora/5b24921bfdbe4d2eaad8aca1b579bb8c_pytorch_lora_weights.safetensors",
//                         ageGroup: "BOOMER",
//                         race: "BLACK",
//                         gender: "FEMALE"
//                     },
//                     mira: {
//                         name: "Mira",
//                         lora: "https://storage.googleapis.com/fal-flux-lora/ba46ae2750924ca78d02600269f46733_pytorch_lora_weights.safetensors",
//                         ageGroup: "BOOMER",
//                         race: "ASIAN",
//                         gender: "FEMALE"
//                     },
//                     stephanie: {
//                         name: "Stephanie",
//                         lora: "https://storage.googleapis.com/fal-flux-lora/6374d6b3076a4144b2815c262b3c71b0_pytorch_lora_weights.safetensors",
//                         ageGroup: "BOOMER",
//                         race: "HISPANIC",
//                         gender: "FEMALE"
//                     },
//                     kate: {
//                         name: "Kate",
//                         lora: "https://storage.googleapis.com/fal-flux-lora/ec0bf8e9ee2a43cd950867ab3e1c940c_pytorch_lora_weights.safetensors",
//                         ageGroup: "BOOMER",
//                         race: "WHITE",
//                         gender: "FEMALE"
//                     },
//                     jamal: {
//                         name: "Jamal",
//                         lora: "https://storage.googleapis.com/fal-flux-lora/b0e04c82174843ac9f3397fd6aef754e_pytorch_lora_weights.safetensors",
//                         ageGroup: "BOOMER",
//                         race: "BLACK",
//                         gender: "MALE"
//                     },
//                     bill: {
//                         name: "Bill",
//                         lora: "https://storage.googleapis.com/fal-flux-lora/6128ca9d467a42929b1f2655a5db7e33_pytorch_lora_weights.safetensors",
//                         ageGroup: "BOOMER",
//                         race: "ASIAN",
//                         gender: "MALE"
//                     },
//                     diego: {
//                         name: "Diego",
//                         lora: "https://storage.googleapis.com/fal-flux-lora/2c8478148730425cb9b2cd9ad47ae8eb_pytorch_lora_weights.safetensors",
//                         ageGroup: "BOOMER",
//                         race: "HISPANIC",
//                         gender: "MALE"
//                     },
//                     dave: {
//                         name: "Dave",
//                         lora: "https://storage.googleapis.com/fal-flux-lora/d968f63e177f491fa18cf8482a19a29d_pytorch_lora_weights.safetensors",
//                         ageGroup: "BOOMER",
//                         race: "WHITE",
//                         gender: "MALE"
//                     }
//                 },
//                 eb = () => {
//                     let e = Object.keys(ek);
//                     return e[Math.floor(Math.random() * e.length)]
//                 },
//                 ex = e => {
//                     let t = ek[e];
//                     return t[Math.floor(Math.random() * t.length)]
//                 },
//                 ev = e => {
//                     let t = eN[e];
//                     return t[Math.floor(Math.random() * t.length)]
//                 },
//                 ek = {
//                     healthcare: ["AG1", "Olly", "The Nue Co.", "Golde", "Fitbit", "Apple Health", "Oura Ring", "Whoop", "Peloton", "Everlywell", "23andMe", "Pfizer", "Johnson & Johnson", "Novartis", "Moderna", "Strava", "FitOn", "Aaptiv"],
//                     fashion: ["Gucci", "Zara", "H&M", "Nike", "Adidas", "Puma", "Prada", "Balenciaga", "Supreme", "Urban Outfitters", "Shein", "Lululemon", "Fenty", "Levi's", "ASOS", "Uniqlo", "AllSaints", "Victoria's Secret", "Off-White", "Alo Yoga", "Reformation", "Madewell", "Patagonia", "Forever 21", "Anthropologie", "PacSun", "Guess", "Champion", "Fila", "New Balance"],
//                     logistics: ["FedEx", "UPS", "DHL", "Amazon", "Instacart", "DoorDash", "Uber Freight", "Postmates", "Grubhub", "Gopuff", "Temu", "Shopify", "Deliveroo", "UberEats", "South West", "Spirit Airlines", "Emirates", "American Airlines"],
//                     entertainment: ["Disney", "Netflix", "HBO Max", "Spotify", "YouTube", "Amazon Prime Video", "Apple", "Hulu", "TikTok", "Snapchat", "Twitch", "Roku", "Warner Bros.", "Paramount+", "Peacock", "PlayStation Studios", "Xbox Game Studios", "Crunchyroll", "Audible", "SoundCloud", "Vimeo", "Vevo", "CNN", "FOX", "The BBC", "NBC"],
//                     hospitality: ["Airbnb", "Marriott", "Hilton", "Hyatt", "Four Seasons", "Ritz-Carlton", "Moxy Hotels", "Fairmont", "Holiday Inn", "Red Roof Inn", "Sheraton", "Embassy Suites", "Hyatt Regency", "Marriott", "Motel 6"],
//                     education: ["Coursera", "Udemy", "Khan Academy", "Duolingo", "Harvard University", "Stanford University", "University of California, Berkeley", "New York University (NYU)", "University of Southern California (USC)", "University of Michigan", "MIT", "Western Governors University", "University of Phoenix", "LinkedIn Learning", "Yale University", "Princeton University", "University of Cambridge", "University of Oxford", "Georgetown University", "Brown University", "University of Toronto", "McGill University", "University of Pennsylvania", "California Institute of Technology (Caltech)", "Boston University", "Duke University", "Johns Hopkins University", "Columbia University"],
//                     manufacturing: ["Tesla", "Ford", "General Motors", "Boeing", "Toyota", "Honda", "Caterpillar", "3M", "SpaceX", "John Deere", "Northrop Grumman", "Lockheed Martin", "Raytheon", "Blue Origin"],
//                     finance: ["Goldman Sachs", "JPMorgan Chase", "Robinhood", "Cash App", "Venmo", "Square", "PayPal", "SoFi", "Fidelity", "Vanguard", "Mastercard", "Visa"],
//                     retail: ["Amazon", "Target", "Walmart", "IKEA", "Sephora", "Lush", "Ulta", "Nike", "Adidas", "H&M", "Urban Outfitters", "Shein", "Best Buy", "Foot Locker", "Glossier", "Wayfair", "Temu", "StockX", "Poshmark", "Depop"],
//                     restaurant: ["Chick-fil-A", "Chipotle", "Shake Shack", "Panera Bread", "In-N-Out Burger", "Starbucks", "Five Guys", "Sweetgreen", "Wingstop", "Raising Cane’s", "Taco Bell", "McDonald's", "Popeyes", "Blaze Pizza", "Dunkin' Donuts", "Subway", "Buffalo Wild Wings", "The Cheesecake Factory", "Olive Garden", "Applebee’s", "Red Robin", "IHOP", "PF Chang’s", "Noodles & Company", "Qdoba", "Del Taco", "California Pizza Kitchen", "Panda Express"]
//                 },
//                 eN = {
//                     healthcare: ["I got fired after I caught the doc prescribing more than just pills in the break room...", "I'm the therapist who got fired cause my 'relaxation techniques' were too hands-on...", "I quit nursing after I found how much better natural remedies are. Here are my top ones...", "I lost my medical license after exposing a pharmaceutical company. Heres what they dont want you to know...", "I got fired as a dentist after I made 'oral care' too fun...", "I lost my job as a yoga instructor after I helped my customers more than just stretch muscles. Here's my secrets to great health...", "I was a nurse but got fired after sleeping with my 92 year old patient. Heres everything your nurse wont tell you...", "I quit after discovering the hospital was reusing single-use medical devices. Here's what patients don't know...", "I got fired for exposing how the clinic was billing insurance for procedures never performed. Here's the dark truth...", "I left my nursing job after finding out about the organ donation black market. Here's what hospitals hide...", "I got fired for revealing how doctors get kickbacks for prescribing certain medications. Here's the pharmaceutical truth...", "I quit when I discovered our 'sterile' surgical tools were just wiped down between patients. Here's what hospitals won't tell you...", "I was fired after exposing how the mental health ward was medicating patients for profit. Here's the dark side of healthcare...", "I lost my job after revealing our clinic's fake medical trial data. Here's what research centers hide...", "I quit when I found out the hospital was swapping expensive medications with generics. Here's what patients don't know...", "I got fired for exposing how the rehab center was keeping patients addicted. Here's the truth about addiction treatment...", "I left after discovering our 'board-certified' doctors bought their credentials online. Here's what clinics hide...", "I was fired for revealing how the hospital prioritized wealthy patients. Here's the dark side of healthcare...", "I quit after finding out our 'revolutionary' treatments were just placebos. Here's what medical spas hide...", "I got fired for exposing how patient records were being sold to marketing companies. Here's the truth about medical privacy..."],
//                     fashion: ["I got fired when our boss tried to hush up that our luxurious line was made with child labor...", "I got fired after exposing 'eco-friendly' materials sourced from illegal deforestation. Heres what the fashion industry wont tell you...", "I quit my job after CEO's decision to cut costs led to unsafe working conditions in our factories. Here's the secrets of the fashion industry...", "I got fired from the casino after discovering the VIP client list was used to launder money, not just for exclusive access. Here's my casino secrets...", "I quit my fashion job after our 'ethical sourcing' campaign was a facade for exploiting local workers. Here's what the fashion industry wont tell you...", "I left my job after the startup asked to alter sales reports to show better performance than reality. Here's the dark secrets of fashion...", "I got fired after exposing how our 'vegan leather' was actually worse for the environment. Here's what fashion brands hide...", "I quit when I discovered our 'handmade in Italy' items were mass-produced in sweatshops. Here's the truth about luxury fashion...", "I was fired for revealing how our 'sustainable collection' used toxic dyes. Here's what fashion brands won't admit...", "I left after finding out our 'size inclusive' campaign used padded models. Here's the dark side of fashion marketing...", "I got fired for exposing how runway samples were made by unpaid interns. Here's what fashion houses hide...", "I quit when I discovered our 'cruelty-free' testing was just outsourced to unregulated labs. Here's the truth about cosmetics...", "I was fired after revealing how our 'limited edition' items were just regular stock with new labels. Here's what brands hide...", "I left after finding out our 'celebrity collaborations' were designed by underpaid freelancers. Here's the fashion industry truth...", "I got fired for exposing how our 'recycled materials' were actually virgin plastics. Here's what sustainable fashion hides...", "I quit when I discovered our 'artisanal craftsmen' were actually machines. Here's what luxury brands won't tell you...", "I was fired for revealing how our 'custom fitted' service was a standardized scam. Here's the truth about tailoring...", "I left after finding out our 'vintage collection' was made with new materials to look old. Here's what fashion retailers hide...", "I got fired for exposing how our 'archive pieces' were actually modern reproductions. Here's what collectors don't know...", "I quit when I discovered our 'ethically sourced diamonds' came from conflict zones. Here's the truth about jewelry fashion..."],
//                     manufacturing: ["I got fired from the car factory after exposing they were using counterfeit airbags. Here's what they dont want you to know...", "I quit after finding out we were recycling expired baby formula with new labels. Here's the dark side of manufacturing...", "I lost my job after catching my supervisor falsifying safety inspection reports. Here's what manufacturers wont tell you...", "I got fired for refusing to install faulty parts in luxury vehicles to cut costs. Here's what you dont know about car manufacturing...", "I quit after discovering our 'Made in USA' products were actually made in sweatshops. Here's the truth about manufacturing...", "I was fired after exposing how our 'quality control' was just a marketing gimmick. Here's what manufacturers hide from you...", "I quit when they made us skip essential safety checks to meet production quotas. Here's the manufacturing industry's dark side...", "I got fired after revealing our 'military-grade' materials were dollar store quality. Here's what you don't know about manufacturing...", "I left after finding out our 'eco-friendly' factory was dumping waste at night. Here's the truth about green manufacturing...", "I quit when management covered up multiple worker injuries to avoid OSHA. Here's what really happens in factories..."],
//                     logistics: ["I was fired from the post office after I sent a Truck to the wrong country. Here's what the post office wont tell you...", "I caught my post office job manager taking $$$ to ship out illegal packages so I quit. Here's what you dont know about the shipping industry...", "A rookie ran over my foot while getting forklift certified so I quit. Here's what you dont know about your post office", "We were losing packages at the post office and uncovered my boss stealing adult toys. Heres the dark side of working in shipping...", "I quit after finding out our 'express delivery' packages were sitting in warehouses for days. Here's what shipping companies hide...", "I got fired for exposing how damaged packages were being resealed and delivered anyway. Here's the truth about shipping...", "I left after discovering our 'eco-friendly' delivery routes were actually longer to save money. Here's what couriers won't tell you...", "I got fired after revealing how priority mail was treated exactly like regular mail. Here's what the post office hides...", "I quit when I found out managers were stealing items from 'lost' packages. Here's the dark side of package delivery...", "I was fired after exposing how delivery drivers were forced to skip lunch breaks. Here's what shipping companies won't admit...", "I lost my job after revealing our package insurance was basically useless. Here's what you don't know about shipping...", "I quit after finding out how many medications were 'lost' in our facility. Here's the truth about mail delivery...", "I got fired for exposing our fake delivery attempt scam to save time. Here's what delivery services hide...", "I left after discovering holiday packages were deliberately delayed to charge rush fees. Here's the shipping industry's dark side...", "I was fired for revealing how international tracking numbers were completely fake. Here's what shipping companies don't tell you..."],
//                     entertainment: ["I got fired from my acting job after sleeping with the makeup artist. Heres the dark side of the entertainment industry", "I left my talent recruiting job after a celebrity's request turned into a very personal encounter. Heres what you dont know about the entertaimnt industry...", "I left my hollywood job after being a diddy party guest. Here's what you dont know about the acting industry...", "I quit after discovering how reality shows were completely scripted with fake drama. Here's the truth about TV...", "I got fired for exposing how talent show voting was rigged by producers. Here's what TV networks hide...", "I left my job after finding out child stars were being exploited off-camera. Here's the dark side of Hollywood...", "I was fired after revealing how movie budgets were used to launder money. Here's what producers won't tell you...", "I quit when I discovered our 'live' shows were pre-recorded months ago. Here's the truth about television...", "I got fired after exposing how stunt accidents were covered up on set. Here's what Hollywood hides...", "I left after seeing how award shows were decided by bribes not talent. Here's the truth about entertainment...", "I was fired for revealing how celebrities fake their social media followers. Here's what agents won't tell you...", "I quit after discovering our 'audience reactions' were all paid actors. Here's the truth about TV shows...", "I got fired after exposing how movie reviews were bought and paid for. Here's what critics won't admit...", "I left when I found out about the fake celebrity charity events. Here's what Hollywood doesn't want you to know...", "I was fired for revealing how casting couch culture is still alive. Here's the dark side of Hollywood..."],
//                     hospitality: ["I got fired from the hotel for using the guest list to meet with celebs. Here's what you don't know about the hospitality industry...", "I quit after the management cut corners on food safety. Here's what you don't know about the hospitality industry...", "I got fired for giving away free upgrades to every attractive guest. Here's what you don't know about the hospitality industry...", "I was dismissed for sneaking into a guest's room to use their minibar. Here's what you don't know about the hospitality industry...", "I quit after refusing to cover up a bed bug infestation. Here's what you don't know about the hospitality industry...", "I quit when asked to fake five-star reviews for the hotel online. Here's what you don't know about the hospitality industry...", "I quit when I found out the hotel was using expired food for staff meals. Here's what you don't know about the hospitality industry...", "I was fired for letting my friends use the hotel pool for free. Here's what you don't know about the hospitality industry..."],
//                     education: ["I got fired after exposing how the school was falsifying test scores. Here's what they don't want parents to know...", "I quit teaching when I discovered the principal was selling college admission spots. Here's the dark side of education...", "I lost my job for refusing to pass failing students whose parents donated big money. Here's what schools won't tell you...", "I got fired after exposing how our 'special needs program' was just a storage room. Here's the truth about education...", "I quit when I found out the school was using donation money for admin bonuses. Here's what educators won't tell you...", "I was fired for revealing how our 'gifted program' was based on parent connections. Here's the dark side of private schools...", "I lost my position after exposing the school's fake attendance records for funding. Here's what your child's school hides...", "I quit after discovering our textbooks were carefully censored versions. Here's what schools don't want you to know...", "I got fired for revealing how the school handled bullying cases differently for rich kids. Here's the truth about education...", "I left teaching after finding out our 'college prep' program was all smoke and mirrors. Here's what schools won't admit...", "I was fired for exposing how we manipulated special education classifications for funding. Here's the dark truth...", "I quit when I discovered our 'award-winning' programs were completely fabricated. Here's what educators hide..."],
//                     finance: ["I got fired after pointing out our firm's tax evasion scheme. Here's what you don't know about the finance industry...", "I was let go for refusing to push high-fee financial products on low-income clients. Here's what you don't know about the finance industry...", "I was dismissed for refusing to approve loans that clearly wouldn't be repaid. Here's what you don't know about the finance industry...", "I quit when I found out our financial advisory was giving tips based on insider information. Here's what you don't know about the finance industry...", "I got fired after I wouldn't falsify financial statements to make our performance look better. Here's what you don't know about the finance industry...", "I was let go for refusing to partake in a Ponzi scheme disguised as a legitimate investment fund. Here's what you don't know about the finance industry...", "I quit after realizing our 'free' financial seminars were just sales pitches for unnecessary products. Here's what you don't know about the finance industry...", "I was dismissed for trying to implement a more transparent fee structure. Here's what you don't know about the finance industry...", "I lost my job for warning clients about the impending market crash against company policy. Here's what you don't know about the finance industry...", "I got fired for refusing to lend money to a friend with no collateral, even if it was against the bank's policy. Here's what you don't know about the finance industry...", "I was let go for highlighting discrepancies in our financial forecasts. Here's what you don't know about the finance industry...", "I quit when I found out bonuses were tied to how many questionable mortgages we could approve. Here's what you don't know about the finance industry...", "I was sacked for not pushing the latest crypto investment scheme onto our clients. Here's what you don't know about the finance industry...", "I lost my job for advocating for a client against our firm's interests in a dispute. Here's what you don't know about the finance industry...", "I got fired for accidentally revealing our CEO's personal investments during a public interview. Here's what you don't know about the finance industry..."],
//                     retail: ["I got fired for telling customers the real difference between 'sale' and 'clearance' items. Here's what you don't know about the retail industry...", "I was let go for refusing to pressure customers into buying extended warranties they didn't need. Here's what you don't know about the retail industry...", "I lost my job for marking down prices on items to help struggling families, against company policy. Here's what you don't know about the retail industry...", "I got fired after I revealed how our 'organic' produce was often just regular produce with a pricier label. Here's what you don't know about the retail industry...", "I was dismissed for refusing to pad my sales numbers with false entries. Here's what you don't know about the retail industry...", "I was sacked for bringing up the issue of selling expired products. Here's what you don't know about the retail industry...", "I got fired after I accidentally let slip that our 'sustainable fashion' used child labour. Here's what you don't know about the retail industry...", "I quit when I was asked to keep a blind eye to the store's tax evasion practices. Here's what you don't know about the retail industry...", "I got fired after exposing how our 'made in USA' products were actually from sweatshops. Here's what retail stores hide...", "I quit when I discovered managers were reselling returned items as new. Here's the dark side of retail...", "I was fired for revealing how our designer outlet products were actually cheap knockoffs. Here's what stores won't tell you...", "I lost my job after exposing the fake 'going out of business' sale that never ended. Here's the truth about retail sales...", "I quit after finding out our 'premium' brands were the same as budget ones with different labels. Here's what retailers hide...", "I got fired for telling customers how the store credit card ruins their credit score. Here's what retail stores won't admit...", "I was let go after revealing how our 'price matching' policy was designed to never work. Here's the retail industry's secrets...", "I quit when I caught managers changing expiration dates on perishable items. Here's what grocery stores don't tell you...", "I got fired for exposing how our 'exclusive' membership program was actually a data mining scam. Here's the truth about retail...", "I lost my job after revealing the real reason behind our constant 'inventory shortages'. Here's what stores hide...", "I quit after discovering our 'ethically sourced' diamonds were actually conflict diamonds. Here's what jewelry stores hide...", "I was fired for exposing how our 'personal shoppers' were trained to manipulate vulnerable customers. Here's the dark truth...", "I lost my job for revealing how our 'satisfaction guarantee' was designed to be impossible to claim. Here's what retailers hide...", "I quit after finding out our 'recycling program' just dumped everything in landfills. Here's what stores won't tell you...", "I got fired for exposing how our 'luxury' skincare products were just repackaged drugstore brands. Here's the beauty industry secret...", "I left after discovering our 'certified pre-owned' electronics were just cleaned up broken returns. Here's what stores hide..."],
//                     restaurant: ["I got fired for refusing to serve a customer who was clearly overserved. Here's what you don't know about the restaurant industry...", "I was let go for revealing the 'secret' ingredient in our signature dish was just a common spice from the dollar store. Here's what you don't know about the restaurant industry...", "I quit after finding out our 'homemade' pasta was actually store-bought and just reheated. Here's what you don't know about the restaurant industry...", "I lost my job for not upselling enough during service, even when customers clearly didn't want more. Here's what you don't know about the restaurant industry...", "I got fired when I wouldn't lie about a dish being 'freshly made' when it was hours old. Here's what you don't know about the restaurant industry...", "I was dismissed for refusing to serve a dish I knew was undercooked. Here's what you don't know about the restaurant industry...", "I quit after being asked to alter food orders to save on ingredients, compromising quality. Here's what you don't know about the restaurant industry...", "I was sacked for giving honest feedback on our menu items in a customer survey. Here's what you don't know about the restaurant industry...", "I lost my job for not laughing at a rude customer's 'joke' about my service speed. Here's what you don't know about the restaurant industry...", "I got fired for accidentally revealing that our 'special of the day' was just yesterday's leftovers. Here's what you don't know about the restaurant industry...", "I was let go for refusing to overcharge a tourist who didn't know our regular prices. Here's what you don't know about the restaurant industry...", "I quit when I found out we were diluting our premium spirits with cheaper brands. Here's what you don't know about the restaurant industry...", "I was dismissed for not pushing the daily specials which were often about to expire. Here's what you don't know about the restaurant industry...", "I lost my job for telling a customer the truth about why their food was taking so long in the kitchen. Here's what you don't know about the restaurant industry...", "I got fired after I wouldn't comply with the manager's request to reduce portion sizes without reducing prices. Here's what you don't know about the restaurant industry...", "I was let go for refusing to participate in a fake health inspection to boost our rating. Here's what you don't know about the restaurant industry...", "I quit when I learned our 'gluten-free' items were just regular items with a different label. Here's what you don't know about the restaurant industry...", "I was sacked for accidentally dropping a tray of expensive wine, but really for complaining about the working conditions. Here's what you don't know about the restaurant industry...", "I lost my job for not pretending to like the owner's terrible culinary experiments on the menu. Here's what you don't know about the restaurant industry...", "I got fired for refusing to serve a customer who was harassing my colleagues. Here's what you don't know about the restaurant industry..."]
//                 },
//                 eI = () => {
//                     let e = Object.keys(eS);
//                     return e[Math.floor(Math.random() * e.length)]
//                 },
//                 eT = e => {
//                     let t = eS[e];
//                     return t[Math.floor(Math.random() * t.length)]
//                 },
//                 eE = e => {
//                     let t = ej[e];
//                     return t[Math.floor(Math.random() * t.length)]
//                 },
//                 eS = {
//                     fitness: ["CrossFit Games Athlete", "Top personal trainer in hollywood", "My uncle was the top NFL chiropractor", "My brother is a Gymshark Athlete", "Powerlifting Champion", "Bodybuilder", "Ex Worlds strongest man", "My cousin is the top strength coach for Olympic athletes", "Former Navy SEAL fitness expert", "High-Performance Coach for Ultra-Marathon Runners", "Personal Trainer for Police and Firefighters", "Ex-NBA Player’s Strength and Conditioning Coach", "Top Fitness Trainer for Jeff Bezos", "Fitness Coach for MMA Fighters", "Personal Trainer for the richest families in Monaco", "Fitness Instructor for elite athletes in Switzerland"],
//                     skincare: ["Top Dermatologist from Hollywood", "CeraVe Dermatologist", "Top Esthetician in New York", "La Mer Skincare Consultant", "L’Or\xe9al Skin Expert", "Sephora Skincare Advisor", "Top Esthetician in Vegas", "Skincare Specialist for Anti-Aging", "Holistic Skincare Expert Specializing in Natural Remedies", "Skincare Specialist for the richest families in Dubai", "Dermatologist for celebrity clients in Beverly Hills"],
//                     nutrition: ["NFL Team Nutritionist", "Hollywood Vegan Chef", "My cousin is the highest paid nutritionist in our city", "Specialist in Gut Health and Digestive Issues for presidents", "Top Nutritionist for Hormonal Imbalance (worked with Kamala)", "Specialist in Metabolic Disorders and weight loss", "Personal Chef for billionaires in Singapore", "Chef for richest Families in {BLANK} country"],
//                     beauty: ["Celebrity Makeup Artist for the Oscars", "Hair Stylist for Victoria’s Secret Models", "Dermatologist Specializing in Anti-Aging Treatments", "Facialist for Hollywood Stars", "Eyebrow Expert from Beverly Hills", "Luxury Spa Facial Specialist", "Hairstylist for Fashion Week in Paris", "Expert Nail Artist from LA’s Top Salon", "Aesthetic Nurse for Natural-Looking Enhancements", "Laser Hair Removal Specialist", "Microblading Specialist from NYC", "Skincare Formulator for Luxury Brands"]
//                 },
//                 ej = {
//                     fitness: ["I was the highest paid personal trainer in hollywood but they fired me after I revealed these secrets...", "The one fitness myth everyone believes but is actually sabotaging your gains...", "Why the most popular workout at the gym is secretly destroying your body...", "I've trained 50 celebrities and here's the one exercise they all hate...", "The supplement industry doesn't want you to know this about pre-workouts...", "This weight loss method went viral, but here's what no one tells you...", "I discovered the real reason gyms hate this at-home workout routine...", "The diet that all fitness influencers follow but won't share...", "Why your workout plan might be making you gain weight, not lose it...", "The fitness hack that got me banned from every gym in Los Angeles...", "Here's why you should never do cardio first thing in the morning...", "The truth about yoga that yoga studios don't want you to know...", "I've found the one stretch that professional athletes do but keep secret...", "This is why every fitness expert is now promoting intermittent fasting, but not how you think...", "The exercise that increases your metabolism by 50% that nobody talks about...", "Why the 'perfect' body shape might be the most overrated goal in fitness...", "I was blacklisted for exposing this gym owner's biggest secret...", "The common gym equipment that's actually harmful to your health...", "How a simple change in your workout routine can boost your energy levels dramatically...", "This is what happens when you do the exact opposite of what fitness gurus tell you...", "I uncovered the fitness routine that makes you look younger, but it's not what you expect...", "The fitness industry's biggest lie about muscle building supplements...", "The reason why your calorie counting might be completely off...", "Fitness experts are terrified you'll find out about this 5-minute daily habit...", "Here's how a single food item can sabotage your entire fitness journey...", "I was paid to keep this workout technique under wraps, but here it is...", "The one fitness class your gym won't tell you about because it’s too effective...", "Why the most famous fitness influencers never talk about this simple exercise...", "The shocking truth about the 'healthy' drink everyone in the fitness world is pushing..."],
//                     skincare: ["I've worked with A-list celebrities, here's the one skincare secret they begged me not to share...", "This common skincare ingredient is actually aging your skin faster...", "Why your $200 cream is no better than a $5 one...", "The shocking reason dermatologists avoid recommending this popular product...", "I discovered this DIY hack that makes my skin glow more than any luxury skincare line...", "The one rule all skincare brands break that's ruining your skin...", "This fruit from your kitchen can do what Botox does, naturally...", "Why the beauty industry is terrified of you learning about this ancient skincare ritual...", "The skincare routine that made my clients look 10 years younger, but dermatologists hate it...", "The truth about sunscreen that no one in the skincare industry wants you to know...", "How a single oil from the grocery store doubled my skin's hydration...", "The skincare trend that's secretly drying out your skin...", "This simple change in your skincare routine will make you look like you've had a facelift...", "Why everyone in Hollywood uses this one ingredient that you've probably never heard of...", "I was banned from the beauty industry for revealing this antioxidant's real effect...", "The skincare ingredient that caused my skin to transform overnight...", "The one skincare mistake you're making that's causing premature aging...", "This is why some people never seem to age, and it's not genetics...", "The ingredient in your moisturizer that's actually clogging your pores...", "Why the most expensive skincare products might be the least effective...", "The one ingredient everyone in the beauty industry uses but won't admit to...", "I discovered the skincare routine that made my skin look 10 years younger overnight...", "Why the most hyped skincare product is actually the least effective...", "Here's the secret to achieving Korean 'glass skin' without breaking the bank...", "The simple skincare hack that's better than any expensive procedure...", "I was the head esthetician at a 5-star spa until I spilled these industry secrets...", "The truth about 'natural' skincare that will make you rethink your routine...", "This ingredient in your skincare could be the reason for your breakouts, not the cure...", "The skincare brand that celebrities use in private but won't endorse publicly...", "Why dermatologists are quietly slipping this one food into their diet for better skin..."],
//                     nutrition: ["My 74 year old mom slowed her aging using nutrition tips she learned as a model. Here's what she does...", "The one fruit that's been dubbed the 'fountain of youth' by Hollywood insiders...", "I discovered the food combination that turns back the clock on your body, and it's not what you'd expect...", "The nutrient all centenarians swear by, but nobody talks about...", "This common kitchen spice is the secret to looking a decade younger...", "The diet that made my 80-year-old uncle eat like a teenager and feel better than ever...", "Why the most overlooked vitamin could be your ticket to eternal youth...", "The surprising beverage that hydration experts claim prevents wrinkles...", "I fed my family this 'magic' meal once a week, and we all look younger than our age...", "The ancient grain that’s been quietly reversing aging for centuries...", "This one change in your diet will make your skin glow like you're 25 again...", "The dietary secret that kept a famous nutritionist looking young into her 90s...", "Why your favorite comfort food could be the key to slowing down time...", "The snack that's been secretly used by royals to maintain their youthful appearance...", "How a single herb from your garden can make you look years younger...", "The superfood that science says can reverse aging at the cellular level...", "A dietitian's confession: The one food I eat every day to look this young...", "This surprising vegetable is the reason my grandmother aged backwards...", "I was laughed at for this diet choice, but now everyone wants my skin...", "The smoothie ingredient that's like Botox in a blender...", "The one vegetable that's better for your skin than any cream on the market...", "Why this ancient grain is Hollywood's secret to looking youthful...", "The food everyone eats that's actually speeding up your aging process...", "This spice in your pantry can turn back the clock on your skin, but there's a catch...", "Discover the 'forbidden' fruit that's the key to ageless beauty...", "The one drink that's been aging you without you even noticing...", "The nutrient that's been left out of your diet that's crucial for eternal youth...", "Why the diet trend nobody talks about is the real anti-aging solution...", "The surprising kitchen ingredient that's been used for centuries to maintain youth...", "This common kitchen herb is like a time machine for your cells..."],
//                     beauty: ["My 74-year-old mom looks 30 thanks to these beauty secrets she learned in Hollywood...", "The one beauty trick that celebrities use but keep under wraps...", "I discovered the homemade mask that replaced all my expensive skincare products...", "The beauty ingredient dermatologists hate but gives you flawless skin...", "Here's the real reason why some people always look like they have the perfect skin...", "This kitchen staple is the secret to ageless beauty, and it's not avocado...", "The makeup hack that makes you look like you've just had a professional photoshoot...", "Why your grandmother's beauty routine might be the most effective one out there...", "The beauty trend that's actually damaging your skin, but no one will tell you...", "I swapped out my entire beauty routine for this one natural element, and here's why...", "The lipstick color that changes everything about your face shape...", "How a $5 item from the drugstore outdid my $500 skincare regimen...", "The 'ugly' beauty habit that's actually making you beautiful...", "This DIY beauty hack is all over TikTok, but here's what they're not saying...", "The one beauty rule that's been holding you back from looking your best...", "Why the most effective beauty routine is also the most sustainable...", "The shocking beauty secret behind those 'no-makeup' selfies...", "Discover the beauty routine that Japanese women use to look young forever...", "The beauty myth about hydration that's been drying out your skin...", "I was a makeup artist for 20 years; this is the one trick I always kept secret...", "The one beauty ingredient that's been hiding in your pantry all along...", "Why your beauty routine should start in the bedroom, not the bathroom...", "This bizarre beauty trend from the 1800s is making a comeback for a reason...", "The unexpected beauty hack that uses something you throw away every day...", "I found the natural alternative to Botox that's in your spice rack...", "The one beauty rule you can break to look better than ever...", "This ancient beauty ritual is the secret to glowing skin without chemicals...", "The beauty product you've been using wrong, and how to fix it...", "Why this old-school beauty tip is better than any modern serum...", "The makeup removal method that's also a skin rejuvenator, and it's super affordable..."]
//                 },
//                 eC = () => {
//                     let e = Object.keys(eA),
//                         t = e[Math.floor(Math.random() * e.length)],
//                         n = eA[t];
//                     return "".concat(t, " ").concat(n[Math.floor(Math.random() * n.length)])
//                 },
//                 eM = () => {
//                     let e = Math.floor(Math.random() * eO.length);
//                     return eO[e]
//                 },
//                 eA = {
//                     son: ["was tragically killed in a gang-related shooting", "was wrongfully convicted of a crime he didn’t commit and died in prison", "was abducted and murdered by a serial killer", "died after being involved in a tragic school shooting", "was found dead under suspicious circumstances in a foreign country", "was shot by police during a wrongful arrest", "was killed in a hit-and-run and the driver was never found", "was trafficked and found dead months later", "died of a drug overdose after being lured into a trafficking ring", "was killed while protesting for civil rights", "coming out as transgender"],
//                     daughter: ["was abducted and sold into human trafficking, never to be seen again", "was brutally murdered by a stalker she met online", "was poisoned by her own fianc\xe9", "died in a controversial assisted suicide clinic abroad", "was attacked and killed during a home invasion", "died from a drug overdose at a notorious party", "was tortured and murdered by a cult she tried to escape", "was killed in a tragic school bus accident caused by a drunk driver", "was kidnapped and found dead after a massive search effort", "was burned alive by an extremist group while traveling overseas"],
//                     husband: ["was involved in a high-profile assassination and was found dead in his car", "was killed by a business partner in a financial fraud scheme gone wrong", "was murdered by a hired hitman due to a scandalous affair", "was brutally beaten to death by police in a wrongful arrest", "died in a mysterious plane crash while working undercover for the government", "was shot dead by his own brother in a family feud over inheritance", "was found dead in a drug cartel hideout", "was gunned down during an armed robbery at his workplace", "was involved in a deadly political scandal and assassinated", "was lynched by a mob while working as a journalist in a war zone", "coming out as gay after all these years"],
//                     wife: ["was murdered by a jealous ex-lover in a fit of rage", "was found dead in a hotel room under mysterious circumstances", "was killed during an armed robbery at her boutique store", "was a victim of domestic abuse and died after years of hidden torture", "was poisoned by her own children for life insurance money", "was killed by a serial killer targeting wealthy women", "died in a tragic terrorist attack while traveling for work", "was found hanging in an apparent suicide that many suspect was foul play", "was shot and killed during a violent protest she was covering as a journalist", "was killed in a brutal carjacking gone wrong"],
//                     father: ["was found murdered in a corruption scandal involving a high-profile politician", "was killed in a tragic arson attack on his family home", "was executed by a criminal gang after refusing to pay protection money", "was brutally beaten to death while serving time for a crime he didn’t commit", "was lynched by a mob after being wrongfully accused of child abuse", "was killed in a hate crime for defending his neighbor in a violent altercation", "died in a prison riot while awaiting trial for a controversial case", "was assassinated after exposing government secrets in a tell-all book", "was killed during a botched kidnapping for ransom"],
//                     mother: ["was strangled to death by her own husband in a murder-suicide", "was killed in a car bombing orchestrated by a terrorist organization", "was poisoned by her own daughter for inheritance money", "was found murdered in her home after years of spousal abuse", "died after being forced into a dangerous clinical trial by a fraudulent doctor", "was murdered during a botched home invasion", "was attacked and killed by a notorious serial killer targeting mothers", "was killed by a hitman hired by her business rival", "died while being held hostage in a bank robbery gone wrong", "was executed by a cult leader after refusing to participate in a ritual"]
//                 },
//                 eO = ["Greece", "Italy", "Norway", "Japan", "Australia", "France", "Spain", "New Zealand", "Switzerland", "Germany", "Canada", "Iceland", "Sweden", "Thailand", "Portugal", "Mexico", "Netherlands", "Bali", "South Korea", "Dubai", "Argentina", "Denmark", "Austria", "Croatia", "Ireland", "Singapore", "Malaysia", "Vietnam", "Brazil", "Costa Rica", "Fiji"],
//                 eD = () => {
//                     let e = ["spring", "summer", "fall", "winter", "after a snowstorm", "after a hurricane", "back-to-school season", "Christmas season", "Halloween", "Thanksgiving", "after heavy rainfall", "New Year's cleaning", "4th of July", "wedding season", "graduation season"],
//                         t = Math.floor(Math.random() * e.length);
//                     return e[t]
//                 };
//             async function eG(e) {
//                 switch (e) {
//                     case "employee":
//                         return await n.e(7892).then(n.bind(n, 17892));
//                     case "health":
//                         return await n.e(3147).then(n.bind(n, 63147));
//                     case "travel":
//                         return await n.e(108).then(n.bind(n, 60108));
//                     case "weight_long":
//                         return await n.e(4505).then(n.bind(n, 14505));
//                     case "weight_short":
//                         return await n.e(7474).then(n.bind(n, 67474));
//                     case "hustlers":
//                         return await n.e(682).then(n.bind(n, 80682));
//                     default:
//                         throw Error("Invalid template value")
//                 }
//             }

//             function eR(e, t) {
//                 switch (t.toLowerCase()) {
//                     case "hook":
//                         return null == e ? void 0 : e.hook;
//                     case "controversy":
//                         return null == e ? void 0 : e.controversy;
//                     case "filler":
//                         return null == e ? void 0 : e.filler;
//                     case "bait":
//                         return null == e ? void 0 : e.bait;
//                     case "cta":
//                         return null == e ? void 0 : e.cta;
//                     default:
//                         return
//                 }
//             }

//             function e_(e, t, n) {
//                 return "rectangle" === n ? function(e, t) {
//                     e.length;
//                     let n = e.split(" "),
//                         o = [],
//                         a = "";
//                     for (let e of n) {
//                         let n = a + (a ? " " : "") + e;
//                         n.length <= t ? a = n : (a && o.push(a), a = e)
//                     }
//                     if (a && o.push(a), o.length > 1)
//                         for (let e = 0; e < o.length - 2; e++) {
//                             let n = o[e].length,
//                                 a = o[e + 1].length;
//                             if (Math.abs(n - a) > 6) {
//                                 let r = o[e + 1].split(" ");
//                                 if (n < a && r.length > 1) {
//                                     let n = r[0],
//                                         a = o[e] + " " + n;
//                                     a.length <= t && (o[e] = a, o[e + 1] = r.slice(1).join(" "))
//                                 }
//                             }
//                         }
//                     return o.join("\n")
//                 }(e, t) : function(e, t, n) {
//                     let o = [],
//                         a = "",
//                         r = 0,
//                         i = 0,
//                         s = function(e, t) {
//                             let n = Math.max(10, Math.floor(.3 * e)),
//                                 o = [],
//                                 a = Math.floor((e - n) / 2);
//                             for (let r = 0; r <= a; r++) {
//                                 let a = t ? e - 2 * r : n + 2 * r;
//                                 o.push(a)
//                             }
//                             return t ? o : o.reverse()
//                         }(t, n),
//                         l = 0;
//                     for (; i < e.length;) {
//                         let t = e[i];
//                         r + t.length + (r > 0 ? 1 : 0) <= s[l] ? (a += (r > 0 ? " " : "") + t, r += t.length + (r > 0 ? 1 : 0), i++) : (o.push(a), a = "", r = 0, l = Math.min(l + 1, s.length - 1))
//                     }
//                     return a && o.push(a), o.join("\n")
//                 }(e.split(" "), t, "inverted" === n)
//             }(o = i || (i = {})).MALE = "MALE", o.FEMALE = "FEMALE", (a = s || (s = {})).WHITE = "WHITE", a.BLACK = "BLACK", a.ASIAN = "ASIAN", a.HISPANIC = "HISPANIC", (r = l || (l = {})).GENZ = "GENZ", r.MILLENNIAL = "MILLENNIAL", r.BOOMER = "BOOMER";
//             var eP = n(59772),
//                 eL = n(87166),
//                 eF = n(20357);
//             eL.vc({
//                 credentials: eF.env.FAL_KEY || "",
//                 proxyUrl: "/api/fal/proxy"
//             });
//             let eH = {
//                     "9:16": "portrait_16_9",
//                     "3:4": "portrait_4_3",
//                     "1:1": "square_hd"
//                 },
//                 eU = {
//                     flux_schnell: {
//                         model: "fal-ai/flux/schnell"
//                     },
//                     flux_realism: {
//                         model: "fal-ai/flux-realism"
//                     }
//                 };
//             async function eB(e, t, n) {
//                 let {
//                     model: o
//                 } = eU[t], a = {
//                     prompt: e,
//                     image_size: eH[n],
//                     enable_safety_checker: !1
//                 };
//                 "flux_realism" === t && (a.guidance_scale = 3.5), "flux_schnell" === t && (a.num_inference_steps = 12);
//                 try {
//                     let e = await eL.Ld(o, {
//                         input: a,
//                         pollInterval: 5e3,
//                         logs: !0,
//                         onQueueUpdate(e) {}
//                     });
//                     if (!e.images || 0 === e.images.length) throw Error("No image generated");
//                     return e.images[0].url
//                 } catch (e) {
//                     throw console.error("Error generating image:", e), e
//                 }
//             }
//             async function eq(e, t, n) {
//                 let o = {
//                     prompt: e,
//                     image_size: eH[n],
//                     enable_safety_checker: !1,
//                     loras: [{
//                         path: t,
//                         scale: 1
//                     }],
//                     num_images: 1
//                 };
//                 try {
//                     let e = await eL.Ld("fal-ai/flux-lora", {
//                         input: o,
//                         pollInterval: 5e3,
//                         logs: !0,
//                         onQueueUpdate(e) {
//                             "IN_PROGRESS" === e.status && e.logs.map(e => e.message).forEach(console.log)
//                         }
//                     });
//                     if (!e.images || 0 === e.images.length) throw Error("No image generated");
//                     return e.images[0].url
//                 } catch (e) {
//                     throw console.error("Error generating image:", e), e
//                 }
//             }
//             let ez = {
//                 employee: {
//                     topic: {
//                         text: 'The hook should be NO MORE than 20 words\n      Generate 1 hook for the story (the hook should be extremely simple and straight forward about their experience working) of "{{specificName}}".                \n      Use the same company and core storyline, but create minor variations. \n          \n      The hook should always start with "I" or "My" \n      - Be sure to sometimes use CAPS for emphasis \n      - Do NOT use any quotes.\n      - Do not use emojis\n      - Respond with a JSON array of strings, each string being a hook.\n      - Each hook should make the viewer curious \n      - Each hook should end in ... or >>> \n\n      Use these examples as a reference: \n      "{{exampleHook}}"            \n      '
//                     },
//                     slides: {
//                         hook: {
//                             text: 'Generate 3 hooks about working at {{specificName}} in your authentic voice:\n\n        Requirements:\n        - Write each hook in 20 words or less\n        - Must start with "I" or "My"\n        - Each hook should make viewers curious\n        - Always end with "..." or ">>>"\n        - Should be written from the perspective of a {{personaRace}} {{personaAge}} {{personaGender}}\n        - Do NOT use quotes or emojis\n        - Be sure to sometimes use CAPS for emphasis\n        - Each hook should be about their work experience: {{slideshowTopic}}\n        \n        {{#if persona.ageGroup === "GENZ"}}\n        REQUIREMENTS:\n        - MUST write everything in lowercase\n        - Use GenZ slang naturally but do not overuse it (ngl, lowkey, rn, idk, bet, sus, lit, no cap, tbh)\n        - Use text abbreviations (n, bc, tho, idk, rn, tbh, ngl, smh)\n        - Make it sound dramatic but work-related\n        - Use minimal punctuation        \n        \n        Examples:\n        - my toxic manager at walmart made me quit n now im living my best life...\n        - i literally left my desk job bc it was giving bad vibes now watch this>>>\n        - my 9-5 was so mid until i started my own business n now...\n        {{/if}}\n        \n        {{#if persona.ageGroup === "MILLENNIAL"}}\n        REQUIREMENTS:\n        - Mix professional and casual tones\n        - Use millennial phrases (literally, actually, living for)\n        - Focus on career transformation\n        - Can use CAPS for emphasis\n        \n        Examples:\n        - I FINALLY quit my soul-crushing corporate job to start my own business...\n        - My 60-hour work weeks became my own startup and I\'m never looking back>>>\n        - I went from cubicle life to CEO and here\'s the actual tea...\n        {{/if}}\n        \n        {{#if persona.ageGroup === "BOOMER"}}\n        REQUIREMENTS:\n        - Use more traditional business language\n        - Focus on experience and expertise\n        - Maintain professional tone\n        - Can use CAPS for emphasis\n        \n        Examples:\n        - My thirty years of corporate experience led to an unexpected new venture...\n        - I transformed my lifetime of skills into a thriving business>>>\n        - My professional journey took an unexpected turn after four decades...\n        {{/if}}\n        \n        Use these examples as a reference:\n        {{exampleHook}}\n        \n        IMPORTANT: Return a JSON array of 3 unique hooks. Make sure the hooks sound like something written by a {{personaRace}} {{personaAge}} {{personaGender}}.\n\n        IMPORTANT: ONLY use 1 slang word OR 1 abbreveation per sentence/hook\n        ',
//                             image: 'Create a detailed image prompt based on the following slide content: "{{slideshowTopic}}".  \n            The prompt should follow this format:\n\n            Start the prompt with:  \n            "IMG_1018.PNG: Close to medium shot framed to show the subject filling most of the frame, with their shoulders spanning the entire width and their head positioned near the VERY top edge of the image. The subject should be large in the frame, taking up approximately 80% of the height, while still allowing the setting to be visible in the background and the bottom portion of the frame."\n\n            For one person, add:  \n            - "a photo of a [man/woman] looking directly at the camera with a friendly expression."\n\n            For two people, add:  \n            - "a photo of [family members/friends/etc.], both looking directly at the camera with friendly expressions."\n\n            Describe the individuals in detail, regardless of what the slide content implies. Include:  \n            - Their approximate ages (adjust based on context)  \n            - Race, ethnicity, and physical attributes (height, build, skin tone, hair color)  \n            - Facial features and expressions (always describe them looking directly at the camera with friendly expressions)  \n            - Attire: Make sure they are dressed in the appropriate uniform or work attire based on the company name and industry. For example, if they work at Target, they should be in a Target uniform (red shirt, khakis). If they work at McDonald\'s, they should be in a McDonald\'s uniform (branded shirt, hat, apron, etc.).  \n            - Focus only on the small part visible at the top of their outfit, like a neckline or collar, as most of their body will not be shown.\n\n            Describe the setting that relates to {{specificName}} or its industry, including:  \n            - Background elements (home, restaurant, office, store, outdoor location, etc.), kept very minimal, as the focus is on the faces. The background should NOT be blank or plain white; include subtle details like blurred furniture, outdoor scenery, or work-related props that enhance the context.    \n            - If there is only one person mentioned in the slide text, only have one person in the photo. If there are multiple people, only have two people in the photo. NEVER have more than two people in the photo. Slide text "{{slideText}}"          \n            - The background should be in a specific setting (never a single color or minimal) that fits into the theme of {{specificName}}\n\n            Include image quality details:  \n            - Mention bright lighting with no shadows on faces  \n            - Include terms like high contrast, vivid colors, and realistic texture  \n\n            End the prompt with:  \n            "on flickr blog 2015, 2016, 2017. Snapchat blog circa 2015."\n\n            Limit the entire prompt to 4 sentences maximum. Ensure all elements relate directly to {{slideshowTopic}}, {{companyName}}, and its industry, especially in the attire.\n\n            ONLY have one person in the image if "I" is used in the sentence: "{{slideText}}"\n            ONLY have two people if "my" is used in the sentence: "{{slideText}}"\n\n            The photo should be of a {{race}} {{ageGroup}} {{gender}}\n            ',
//                             format: {
//                                 contentType: "text",
//                                 textStyle: "background",
//                                 textColor: "#000000",
//                                 backgroundColor: "#ffffff"
//                             }
//                         },
//                         controversy: {
//                             text: 'Do NOT write about any of these sentences and Do not make the sentences sound like any of these:\n         {{usedText}}\n         \n         CORE REQUIREMENTS:\n         - Each sentence should be NO MORE than 12 words\n         - Write one controversial sentence about working at {{specificName}}\n         - The sentence should spark conversation, gossip, or controversy\n         - Keep each sentence reflecting real-world, believable workplace scenarios\n         - Do NOT use quotes or colons\n         - Do not end the last sentence with a period\n         - Do NOT number sentences\n         - Do NOT include any company names\n         - Do NOT include futuristic or fictional elements\n         - Do NOT start with any of these: {{usedText}}\n         \n         {{#if persona.ageGroup === "GENZ"}}\n         REQUIREMENTS:\n         - Write everything in lowercase\n         - Use GenZ workplace drama phrases (no cap, low key, sus)\n         - Include relevant work abbreviations naturally (wfh, otw, asap)\n         - Make controversies feel relatable to entry-level experiences\n         - Focus on workplace tea and office drama\n         - IMPORTANT: Use ONLY one GenZ slang term per sentence/slide\n         \n         Examples:\n         - low key caught the vp doing the nasty in conference room\n         - bestie got fired for posting tiktoks about client secrets fr\n         {{/if}}\n         \n         {{#if persona.ageGroup === "MILLENNIAL"}}\n         REQUIREMENTS:\n         - Mix professional and spicy tones\n         - Use millennial workplace phrases (literally dying, can\'t even)\n         - Add relevant emojis (☕️, \uD83D\uDC40, \uD83E\uDED6)\n         - Focus on workplace politics and dynamics\n         - Reference modern office culture issues\n         \n         Examples:\n         - Office cameras caught someone\'s spicy OnlyFans content shoot last night \uD83D\uDC40\n         - Expense report reveals someone\'s strip club visit as client meeting ☕️\n         {{/if}}\n         \n         {{#if persona.ageGroup === "BOOMER"}}\n         REQUIREMENTS:\n         - Use refined but pointed language\n         - Write professionally while maintaining controversy\n         - No slang or emojis\n         - Focus on traditional workplace grievances\n         - Reference established business practices\n         \n         Examples:\n         - Executive bathroom cameras reveal unauthorized late-night team building activities\n         - Mysterious budget allocations suggest creative accounting for personal indulgences\n         {{/if}}\n         \n         Reference these controversial examples:\n         {{exampleControversy}}\n\n        IMPORTANT: ONLY use 1 slang word OR 1 abbreveation per sentence\n         \n         IMPORTANT: Return 1 controversial workplace sentence written from the perspective of a {{personaRace}} {{personaAge}} {{personaGender}}. Make sure it sounds authentic to their generational voice while maintaining appropriate workplace controversy         \n         ',
//                             image: 'Based on the following slide content: "{{slideText}}" and related to the company/companies industry: "{{specificName}}", generate a workplace photo prompt focused on the key message.\n\n         IMPORTANT: the prompt should be realistic and based on the slide text without deviating too much: {{slideText}}\n     \n         Choose between:\n         IMG_1018.PNG: quickly taken raw unfiltered Snapchat photo of [workplace object]\n         IMG_1018.PNG: dull neutral toned natural colored Snapchat photo of [workplace scene]\n         \n         Focus on common workplace items/scenes:\n         - Office supplies (staplers, notepads, monitors)\n         - Break room items (coffee cups, lunch containers)\n         - Workplace furniture (desks, chairs, filing cabinets)\n         - Specific brand items relevant to {{specificName}}\n         \n         Required format:\n         - 2-8 words only\n         - Reference specific brands when possible\n         - Include imperfections (blurry, poor lighting)\n         - Must be related to {{specificName}} or its industry\n         - Add "--no people, NONE" for standalone objects\n     \n         \n         Prohibited elements:\n         - People or faces\n         - Phones or mirrors\n         - Screenshots or text\n         - Professional/staged scenes\n         \n         End with: "for Flickr blog 2015, 2016, 2017. Snapchat blog circa 2015"\n         \n         Examples:\n         IMG_1018.PNG: quickly taken raw unfiltered Snapchat photo of stained Starbucks cup on messy desk for Flickr blog 2015, 2016, 2017. Snapchat blog circa 2015 --no people, NONE\n         IMG_1018.PNG: dull neutral toned natural colored Snapchat photo of cluttered McDonald\'s breakroom counter for Flickr blog 2015, 2016, 2017. Snapchat blog circa 2015\n         IMG_1018.PNG: quickly taken raw unfiltered Snapchat photo of overflowing office trashcan for Flickr blog 2015, 2016, 2017. Snapchat blog circa 2015 --no people, NONE\n         IMG_1018.PNG: dull neutral toned natural colored Snapchat photo of dimly lit Amazon warehouse shelf for Flickr blog 2015, 2016, 2017. Snapchat blog circa 2015',
//                             format: {
//                                 contentType: "text",
//                                 textStyle: "background",
//                                 textColor: "#000000",
//                                 backgroundColor: "#ffffff"
//                             }
//                         },
//                         filler: {
//                             text: '\n        Do NOT write about any of these sentences and Do not make the sentences sound like any of these:\n        {{usedText}}\n\n        IMPORTANT: Write about interesting yet realisitc events that happen at work at {{specificName}}, some of the events can be suprising\n\n        REQUIREMENTS:\n        - Each sentence should be NO MORE than 15 words        \n        - Sentences MUST be different from each other\n        - Do NOT use quotes colons\n        - Do not end the last sentence with a period\n        - Do NOT number sentences\n        - Do NOT write about person-centered topics\n        - Do NOT include futuristic or fictional elements\n        - Do NOT start with any of these: {{usedText}}\n        - Do NOT start each sentence with "the"\n        - Use ... when you want to make the reader curious\n\n        {{#if persona.ageGroup === "GENZ"}}\n        REQUIREMENTS:\n        - Write everything in lowercase\n        - Use GenZ workplace slang naturally (grinding, slay, understood the assignment)\n        - Include relevant work abbreviations but use then naturally and not often (Do NOT use words like "fr") (wfh, otw, asap, btw, ily, hehe)\n        - Keep tone casual and energetic\n\n        Examples:\n        - grinding so hard at my tech startup rn no cap\n        - literally slaying this presentation for the team meeting\n        {{/if}}\n\n        {{#if persona.ageGroup === "MILLENNIAL"}}\n        REQUIREMENTS:\n        - Mix professional and casual tones\n        - Use millennial workplace phrases (living for this, crushing it)\n        - Add relevant emojis (\uD83D\uDCBC, \uD83D\uDCAA, \uD83D\uDCC8)\n        - Focus on work-life balance\n\n        Examples:\n        - Crushing these quarterly goals like a boss \uD83D\uDCBC\n        - Finally found that work-life balance at my dream company \n        {{/if}}\n\n        {{#if persona.ageGroup === "BOOMER"}}\n        REQUIREMENTS:\n        - Use traditional business language\n        - Write formally and professionally\n        - No slang or emojis\n        - Focus on experience and expertise\n\n        Examples:\n        - Bringing forty years of expertise to this innovative company\n        - Excellence in leadership drives our success forward\n        {{/if}}\n\n        Make sure each sentence is diffrent from the prior, they should NOT be about the same topic: \n        {{usedText}}\n\n        Make sure to reference these examples:\n        {{exampleFiller}}\n\n        IMPORTANT: Return 5 sentences that each sentence that each have a different structure and sound/read different. The sentences should be written from the perspective of a {{personaRace}} {{personaAge}} {{personaGender}}. Make sure it sounds like something they would write about and in the tone they would write it\n\n        IMPORTANT: ONLY use 1 slang word OR 1 abbreveation for all the 5 sentences\n    ',
//                             image: 'Based on the following slide content: "{{slideText}}" and related to the company/companies industry: "{{specificName}}", generate a workplace photo prompt focused on the key message.\n\n    IMPORTANT: the prompt should be realistic and based on the slide text without deviating too much: {{slideText}}\n\n    Choose between:\n    IMG_1018.PNG: quickly taken raw unfiltered Snapchat photo of [workplace object]\n    IMG_1018.PNG: dull neutral toned natural colored Snapchat photo of [workplace scene]\n    \n    Focus on common workplace items/scenes:\n    - Office supplies (staplers, notepads, monitors)\n    - Break room items (coffee cups, lunch containers)\n    - Workplace furniture (desks, chairs, filing cabinets)\n    - Specific brand items relevant to {{specificName}}\n    \n    Required format:\n    - 2-8 words only\n    - Reference specific brands when possible\n    - Include imperfections (blurry, poor lighting)\n    - Must be related to {{specificName}} or its industry\n    - Add "--no people, NONE" for standalone objects\n\n    \n    Prohibited elements:\n    - People or faces\n    - Phones or mirrors\n    - Screenshots or text\n    - Professional/staged scenes\n    \n    End with: "for Flickr blog 2015, 2016, 2017. Snapchat blog circa 2015"\n    \n    Examples:\n    IMG_1018.PNG: quickly taken raw unfiltered Snapchat photo of stained Starbucks cup on messy desk for Flickr blog 2015, 2016, 2017. Snapchat blog circa 2015 --no people, NONE\n    IMG_1018.PNG: dull neutral toned natural colored Snapchat photo of cluttered McDonald\'s breakroom counter for Flickr blog 2015, 2016, 2017. Snapchat blog circa 2015\n    IMG_1018.PNG: quickly taken raw unfiltered Snapchat photo of overflowing office trashcan for Flickr blog 2015, 2016, 2017. Snapchat blog circa 2015 --no people, NONE\n    IMG_1018.PNG: dull neutral toned natural colored Snapchat photo of dimly lit Amazon warehouse shelf for Flickr blog 2015, 2016, 2017. Snapchat blog circa 2015',
//                             format: {
//                                 contentType: "text",
//                                 textStyle: "background",
//                                 textColor: "#000000",
//                                 backgroundColor: "#ffffff"
//                             }
//                         },
//                         bait: {
//                             text: 'Create one compelling work experience sentence with comment bait about {{specificName}} in your authentic voice:\n\n        REQUIREMENTS:\n        - Sentence must be NO MORE than 12 words\n        - Include a call to action for comments\n        - Make a free claim that viewers can get by commenting\n        - Add line break before comment line\n        - Do NOT use emojis\n        - Do NOT include anything that has not been invented yet\n        - Do NOT write about these topics: {{usedText}}\n        - ONLY write in english\n        \n        MUST INCLUDE:\n        - A specific claim/result about working at the company\n        - Free solution offered\n        - Comment trigger word\n        - Promise to DM/send solution\n        \n        {{#if persona.ageGroup === "GENZ"}}\n        REQUIREMENTS:\n        - MUST write everything in lowercase\n        - Make it sound like a viral secret\n        - Use minimal punctuation\n        \n        Examples:\n        - learned the secret sauce recipe at mcdonalds that hits different fr\n        comment SAUCE and ill dm you the recipe\n        free secret menu hack\n        comment SAUCE to receive\n        \n        - discovered the smoothie hack at jamba that no one talks about\n        drop SMOOTH and ill send u the exact recipe\n        free secret menu recipe\n        comment SMOOTH for the method\n        {{/if}}\n        \n        {{#if persona.ageGroup === "MILLENNIAL"}}\n        REQUIREMENTS:\n        - Mix professional and casual tones\n        - Use millennial phrases (game-changer, literally)\n        - Focus on quick career insights\n        - Can use CAPS for emphasis\n        \n        Examples:\n        - This Amazon warehouse shortcut LITERALLY doubled my productivity overnight\n        Comment HACK and I\'ll DM you my secret technique\n        Free productivity guide\n        Drop HACK to receive\n        \n        - My Starbucks drink-making method became a total game-changer\n        Comment BARISTA for my exact formula\n        Free drink customization guide\n        Drop BARISTA for the secret\n        {{/if}}\n        \n        {{#if persona.ageGroup === "BOOMER"}}\n        REQUIREMENTS:\n        - Use traditional professional language\n        - Focus on practical workplace solutions\n        - Maintain credible tone\n        - Can use CAPS for emphasis\n        \n        Examples:\n        - Simple office organization system improved team efficiency within days\n        Comment ORGANIZE for detailed method\n        Free workplace efficiency guide\n        Drop ORGANIZE to receive\n        \n        - Time-tested customer service approach increased sales without pressure\n        Comment SALES for complete information\n        Free customer service guide\n        Drop SALES for the solution\n        {{/if}}\n        \n        Use these examples as reference:\n        {{exampleBait}}\n        \n        IMPORTANT: Return one work experience tip with complete comment bait structure that matches the demographic voice of a {{personaRace}} {{personaAge}} {{personaGender}} and clearly outlines the free solution through commenting\n        \n        IMPORTANT: ONLY use 1 slang word OR 1 abbreveation for all the sentences\n        ',
//                             image: 'Based on the following slide content: {{slideText}} and related to the company/companies industry: "{{specificName}}", and the general theme {{slideshowTopic}}, generate a concise image prompt for an amateur photo.\n\nChoose randomly between a casual close-up shot or a natural candid scene that looks like it was quickly taken on a phone camera.\n\nFor close-ups, use this format:\nIMG_1018.PNG: amateur phone photo of [brief_object_description], slightly blurry or off-center\n\nFor wider scenes, use this format:\nIMG_1018.PNG: quick unplanned phone photo of [brief_scene_description], slightly crooked or poorly framed\n\nThe [company_or_industry_context] should alternate between:\n1. A casual view of the specific company: {{specificName}} (e.g., "messy break room at McDonald\'s", "cluttered desk at Goldman Sachs")\n2. A realistic everyday view of the industry (e.g., "half-empty fast food dining area", "messy office desk", "cramped gym corner", "cluttered warehouse shelf")\n- The prompt should capture everyday, imperfect moments either inside or outside the location\n\nThe description should be 2-8 words maximum, focusing on relatable details that an amateur would photograph:\n- Use common objects people actually photograph (e.g., "half-eaten burger on wrapper", "messy stack of paperwork", "worn gym equipment")\n- For objects, use recognizable brands but in casual states (e.g., "empty Starbucks cup with stains", "crumpled Nike gym bag")\n- Include realistic imperfections (e.g., "slightly blurry", "poor lighting", "crooked angle")\n\nDo not include:\n- Faces or People\n- Phones or mirrors\n- Screenshots\n- Direct focus on text\n- Overly staged or professional-looking scenes\n- Unrealistic locations (e.g., scenic fields, perfect landscapes)\n\nFor stand-alone objects add "--no people, NONE" after the end prompt.\n\nEnd with "quick phone pic for Flickr blog 2015, 2016, 2017. Snapchat blog circa 2015."\n\nExamples of realistic amateur prompts:\nIMG_1018.PNG: amateur phone photo of half-empty coffee cup on messy desk, slightly blurry quick phone pic for Flickr blog 2015, 2016, 2017. Snapchat blog circa 2015. --no people, NONE\nIMG_1018.PNG: quick unplanned phone photo of cramped breakroom at McDonalds, poor lighting quick phone pic for Flickr blog 2015, 2016, 2017. Snapchat blog circa 2015.\nIMG_1018.PNG: amateur phone photo of dusty gym equipment corner, slightly crooked quick phone pic for Flickr blog 2015, 2016, 2017. Snapchat blog circa 2015. --no people, NONE\nIMG_1018.PNG: quick unplanned phone photo of messy Target shopping aisle quick phone pic for Flickr blog 2015, 2016, 2017. Snapchat blog circa 2015.\nIMG_1018.PNG: amateur phone photo of overflowing office trash bin, poor lighting quick phone pic for Flickr blog 2015, 2016, 2017. Snapchat blog circa 2015. --no people, NONE\n\nEnsure your generated prompt:\n1. Looks like a real amateur phone photo someone would actually take\n2. Includes natural imperfections and casual framing\n3. Shows everyday objects/scenes in their natural, imperfect state\n4. Alternates between {{specificName}} and generic industry locations\n5. Maintains authenticity over aesthetic perfection',
//                             format: {
//                                 contentType: "text",
//                                 textStyle: "background",
//                                 textColor: "#000000",
//                                 backgroundColor: "#ffffff"
//                             }
//                         },
//                         cta: {
//                             text: 'Create 3 variations of a call-to-action about {{productName}} in your authentic voice:\n\nREQUIREMENTS:\n- Write in 20 words or less\n- Must naturally mention {{productName}} and what it does: {{productDescription}}\n- Make it feel like an insider tip from {{specificName}} employees\n- Always end with "link in bio" or "check link in bio"\n- Should be written from the perspective of a {{personaRace}} {{personaAge}} {{personaGender}}\n- Do NOT use quotes, brackets, or hashtags\n- Do not end the last sentence with a period\n- ONLY write in english\n\n{{#if persona.ageGroup === "GENZ"}}\nREQUIREMENTS:\n- MUST write everything in lowercase\n- Use GenZ slang naturally (ngl, lowkey, rn, idk, bet, sus, lit, no cap, tbh)\n- Use text abbreviations (n, bc, tho, idk, rn, tbh, ngl)\n- Make it sound like a secret tip\n- Use minimal punctuation\n\nExamples:\n- ngl we all use this app at work to skip the boring meetings link in bio\n- lowkey found the best way to get promoted n its not what u think check link in bio\n- literally everyone at work uses this to get ahead rn link in bio\n{{/if}}\n\n{{#if persona.ageGroup === "MILLENNIAL"}}\nREQUIREMENTS:\n- Mix professional and casual tones\n- Use millennial phrases (literally, actually, game-changer)\n- Focus on productivity and success\n- Can use CAPS for emphasis\n\nExamples:\n- This tool LITERALLY doubled my productivity at work and I\'m obsessed check link in bio\n- Everyone on my team is using this career hack and I\'m living for it link in bio\n- Found the actual secret to getting promoted faster at work check link in bio\n{{/if}}\n\n{{#if persona.ageGroup === "BOOMER"}}\nREQUIREMENTS:\n- Use more traditional professional language\n- Focus on efficiency and results\n- Maintain credible tone\n- Can use CAPS for emphasis\n\nExamples:\n- This professional tool improved my entire department\'s efficiency link in bio\n- Discovered a remarkable solution for workplace organization check link in bio\n- After 30 years in business, this tool changed everything link in bio\n{{/if}}\n\nUse these examples as reference:\n{{exampleCta}}\n\nIMPORTANT: Return 3 unique CTAs that incorporate {{productName}} that feels like an insider tip from working at {{specificName}}. The sentences should be written from the perspective of a {{personaRace}} {{personaAge}} {{personaGender}}. Make sure it sounds like something they would write about and in the tone they would write it\n\nIMPORTANT: ONLY use 1 slang word OR 1 abbreveation for all the 3 call-to-actions\n',
//                             image: 'Based on the following slide content: {{usedText}}, and the general theme {{slideshowTopic}}, generate a concise image prompt for an amateur photo.\n\nChoose randomly between a casual close-up shot or a natural candid scene that looks like it was quickly taken on a phone camera.\n\nFor close-ups, use this format:\nIMG_1018.PNG: amateur phone photo of [brief_object_description], slightly blurry or off-center\n\nFor wider scenes, use this format:\nIMG_1018.PNG: quick unplanned phone photo of [brief_scene_description], slightly crooked or poorly framed\n\nThe [company_or_industry_context] should alternate between:\n1. A casual view of the specific company: {{specificName}} (e.g., "messy break room at McDonald\'s", "cluttered desk at Goldman Sachs")\n2. A realistic everyday view of the industry (e.g., "half-empty fast food dining area", "messy office desk", "cramped gym corner", "cluttered warehouse shelf")\n- The prompt should capture everyday, imperfect moments either inside or outside the location\n\nThe description should be 2-8 words maximum, focusing on relatable details that an amateur would photograph:\n- Use common objects people actually photograph (e.g., "half-eaten burger on wrapper", "messy stack of paperwork", "worn gym equipment")\n- For objects, use recognizable brands but in casual states (e.g., "empty Starbucks cup with stains", "crumpled Nike gym bag")\n- Include realistic imperfections (e.g., "slightly blurry", "poor lighting", "crooked angle")\n\nDo not include:\n- Faces or people\n- Phones or mirrors\n- Screenshots\n- Direct focus on text\n- Overly staged or professional-looking scenes\n- Unrealistic locations (e.g., scenic fields, perfect landscapes)\n\nFor stand-alone objects add "--no people, NONE" after the end prompt.\n\nEnd with "quick phone pic for Flickr blog 2015, 2016, 2017. Snapchat blog circa 2015."\n\nExamples of realistic amateur prompts:\nIMG_1018.PNG: amateur phone photo of half-empty coffee cup on messy desk, slightly blurry quick phone pic for Flickr blog 2015, 2016, 2017. Snapchat blog circa 2015. --no people, NONE\nIMG_1018.PNG: quick unplanned phone photo of cramped breakroom at McDonalds, poor lighting quick phone pic for Flickr blog 2015, 2016, 2017. Snapchat blog circa 2015.\nIMG_1018.PNG: amateur phone photo of dusty gym equipment corner, slightly crooked quick phone pic for Flickr blog 2015, 2016, 2017. Snapchat blog circa 2015. --no people, NONE\nIMG_1018.PNG: quick unplanned phone photo of messy Target shopping aisle quick phone pic for Flickr blog 2015, 2016, 2017. Snapchat blog circa 2015.\nIMG_1018.PNG: amateur phone photo of overflowing office trash bin, poor lighting quick phone pic for Flickr blog 2015, 2016, 2017. Snapchat blog circa 2015. --no people, NONE\n\nEnsure your generated prompt:\n1. Looks like a real amateur phone photo someone would actually take\n2. Includes natural imperfections and casual framing\n3. Shows everyday objects/scenes in their natural, imperfect state\n4. Alternates between {{specificName}} and generic industry locations\n5. Maintains authenticity over aesthetic perfection',
//                             format: {
//                                 contentType: "text",
//                                 textStyle: "background",
//                                 textColor: "#000000",
//                                 backgroundColor: "#ffffff"
//                             }
//                         }
//                     }
//                 },
//                 health: {
//                     topic: {
//                         text: "Generate a {{tone}} and highly controversial story topic from the perspective of {{specificName}}. \n        The tip should be surprising, edgy, and challenge common beliefs, focusing on a real and unconventional technique or habit that {{specificName}} personally uses or recommends. \n        Create an attention-grabbing hook that reveals unexpected, shocking, or rebellious methods, industry secrets, or insider tips shared by {{specificName}}. \n        The topic should feel bold, unexpected, yet entirely plausible, based on real-world health practices that go against mainstream advice. \n        Frame it as a personal anecdote or insider revelation, focusing on the potential benefits and the controversial nature of the method. \n        Aim for a tone that’s provocative, bold, and rebellious, designed to appeal to a Gen Z audience that seeks authenticity and disruption in health practices. \n        Do not reference a specific thing but make it general.\n        Examples of controversial yet believable insights include:\n\n        - An NFL team doctor revealing why he secretly avoids protein shakes and what he uses instead for muscle recovery.\n        - Kim Kardashian's hairstylist admitting that skipping conditioner actually leads to healthier, shinier hair—contrary to popular belief.\n        - Taylor Swift’s dermatologist claiming sunscreen is overrated and sharing a natural alternative that keeps her skin flawless.\n        - A Victoria’s Secret model revealing why she avoids “health foods” and swears by fast food for maintaining her figure.\n        - A Hollywood personal trainer exposing why he recommends skipping cardio and what works faster to get fit.        \n\n        Return one sentence that captures the essence of this controversial, edgy health tip, including {{specificName}}. Ensure the tip is specific to {{specificName}} and relates directly to their profession or industry experience.\n        Always use specific names like Kim Kardashian's hairstylist or NFL team doctor. Do NOT use vague terms like 'TikTok influencer' or 'Top wellness coach in NYC'.\n        "
//                     },
//                     slides: {
//                         hook: {
//                             text: 'The hook should be NO MORE than 18 words.\n        Generate 3 hooks for the story: {{slideshowTopic}}.  \n        For the company/industry: {{specificName}}            \n        Use the same company or industry and core storyline, but create minor variations.\n\n        IMPORTANT: ONLY use 1 slang word OR 1 abbreveation for all the hook/sentence\n  \n        Requirements:\n        - The hook should always start with "I was" or "My"\n        - Be sure to sometimes use CAPS for emphasis\n        - Do NOT use any quotes               \n        - Do NOT use emojis       \n        - Do NOT say the specific thing that worked; always make the hook end with curiosity   \n        - Each sentence should end in  "these are my secrets...". If its a women they know then do "these are her secrets", if its about a man then "these are our secrets", etc\n        - ONLY write in english\n \n        {{#if persona.ageGroup === "GENZ"}}\n        REQUIREMENTS:\n        - MUST write everything in lowercase\n        - Use GenZ slang naturally but do not overuse it (MAXIMUM 1 time per slide): (ngl, lowkey, rn, idk, bet, sus, lit, no cap, tbh, vibe)\n        - Use text abbreviations (maximum one time per slide. dont use if slang was used): (n, bc, tho, idk, rn, tbh, ngl, smh, brb, ily)\n        - Make it sound dramatic       \n        - Use minimal punctuation\n\n        Examples of real hooks:\n        - I was recruited to be a victorias secret model but rejected the offer after I saw what they needed me to do it get "in shape"...\n        - My sister and I are the highest paid models in New York ($807,000/yr). Here\'s our secrets...\n        {{/if}}\n \n \n        {{#if persona.ageGroup === "MILLENNIAL"}}\n        Examples of real hooks:\n        - I was a plastic surgeons assitant in hollywood. These are the beauty secrets celebs wont tell you...\n        - I worked at a fashion company in paris. This is what models do to stay in shape\n        - I couldnt make my crush like me until I copied these controversial health secrets...\n        {{/if}}\n \n \n        {{#if persona.ageGroup === "BOOMER"}}\n        Examples of real hooks:\n        - My health was failing, then I tried this one thing and felt like myself again...\n        - I was skeptical about everything, then THIS changed my whole perspective...\n        - My routine was perfect, but THIS one thing made the real difference...\n        {{/if}}\n\n        IMPORTANT: ONLY use 1 slang word OR 1 abbreveation for all the hook/sentence\n ',
//                             image: 'Create a detailed image prompt based on the following slide content: {{slideshowTopic}}.\n            The prompt should follow this format:\n\n            Start the prompt with:\n            "IMG_1018.PNG: Close to medium shot framed to show the subject filling most of the frame, with their shoulders spanning the entire width and their head positioned near the VERY top edge of the image. The subject should be large in the frame, taking up approximately 80% of the height, while still allowing the setting to be visible in the background and the bottom portion of the frame."\n\n            For one person, add:\n            - "photo of a [man/woman] looking directly at the camera with a friendly expression."\n\n            For two people, add:\n            - "photo of a [family members/friends/etc.], both looking directly at the camera with friendly expressions."\n\n            Describe the individuals in detail, regardless of what the slide content implies. Include:\n            - Their approximate ages (adjust based on context)\n            - Race, ethnicity, and physical attributes (height, build, skin tone, hair color)\n            - Facial features and expressions (always describe them looking directly at the camera with friendly expressions)                        \n            - Attire (focus only on the small part visible at the top of their outfit, like a neckline or collar, as most of their body will not be shown)                           \n\n            Describe the setting that relates to {{specificName}} or its industry, including:  \n            - Background elements (home, restaurant, office, store, outdoor location, etc.), kept very minimal, as the focus is on the faces.  \n            - If there is only one person mentioned in the slide text, only have one person in the photo. If there are multiple people, only have two people in the photo. NEVER have more than two people in the photo. Slide text "{{slideText}}"\n            - The background should be in a specific setting (never a single color or minimal) that fits into the theme of {{specificName}}\n\n            Include image quality details:\n            - Mention bright lighting with no shadows on faces\n            - Include terms like high contrast, vivid colors, and realistic texture\n\n            End the prompt with "on flickr blog 2015, 2016, 2017. Snapchat blog circa 2015."\n\n            Limit the entire prompt to 4 sentences maximum. Ensure all elements relate directly to {{slideshowTopic}} and {{companyName}} or its industry.\n\n            ONLY have one person in the image if "I" is used or an ONLY have two people if "my" is used in the sentence: {{slideText}}               \n\n            The photo should be of a {{race}} {{ageGroup}} {{gender}}\n            ',
//                             format: {
//                                 contentType: "text",
//                                 textStyle: "background",
//                                 textColor: "#000000",
//                                 backgroundColor: "#ffffff"
//                             }
//                         },
//                         controversy: {
//                             text: "",
//                             image: "",
//                             format: {
//                                 contentType: "text"
//                             }
//                         },
//                         filler: {
//                             text: '\nDO NOT write about any of these sentences and Do not make the sentences sound like any of these:\n{{usedText}}\n\nIMPORTANT: Create 3 surprising yet actionable health tips related to {{specificName}}\n\nREQUIREMENTS:\n- Each sentence should be NO MORE than 12 words\n- Tips must be different from each other and about different topics\n- Do NOT use quotes or colons\n- Do NOT number sentences or use "Eating/Drinking" starters\n- Do NOT start with any of these: {{usedText}}\n- Each tip should highlight a positive result\n- Sometimes use CAPS for emphasis\n- Do not end the last sentence with a period\n- Do Not use emojis\n- Tips should be specific and actionable\n- IMPORTANT: do not mention any company or specific product name\n\n{{#if persona.ageGroup === "GENZ"}}\nREQUIREMENTS:\n- Write everything in lowercase\n- Use GenZ health slang naturally like yet not restricted to (hits different, clean girl, that girl)\n- Include relevant abbreviations naturally (rn, tbh, ngl)\n- Keep tone casual but informative\n\nExamples:\n- put lemon in ur water before working out hits different\n- sleep with ur phone in another room for main character energy\n{{/if}}\n\n{{#if persona.ageGroup === "MILLENNIAL"}}\nREQUIREMENTS:\n- Mix wellness and casual tones\n- Use millennial health phrases like yet not restricted to (game-changer, literally obsessed)\n- Focus on practical wellness tips\n- Can use CAPS for emphasis\n\nExamples:\n- ALWAYS keep healthy snacks in your desk drawer for afternoon energy\n- Take micro-breaks every hour to reset your mental clarity\n{{/if}}\n\n{{#if persona.ageGroup === "BOOMER"}}\nREQUIREMENTS:\n- Use traditional wellness language\n- Write clearly and professionally\n- Focus on practical health advice\n- Can use CAPS for emphasis\n\nExamples:\n- Stand up from your desk every thirty minutes for better circulation\n- Place a small glass of water beside medications for daily reminder\n{{/if}}\n\nMake sure each tip is different from:\n{{usedText}}\n\nUse these examples as reference but better:\n{{exampleFiller}}\n\nIMPORTANT: Return 5 sentences that each sentence that each have a different structure and sound/read different. The sentences should be written from the perspective of a {{personaRace}} {{personaAge}} {{personaGender}}. Make sure it sounds like something they would write about and in the tone they would write it\n\nIMPORTANT: ONLY use 1 slang word OR 1 abbreveation for all the 5 sentences\n',
//                             image: 'Based on the following slide content: "{{slideText}}", generate a concise health-related image prompt. \n            Choose randomly between a close-up shot of an object or a wider scene.\n            The image prompt should always focus on the outcome of the slide content or the second half.\n\n            For example: "Listening to sound baths daily will boost your productivity at work". The focus for the prompt would be something to do with "productivity and work"            \n\n            For close-ups, use this format:\n            IMG_1018.PNG: quickly taken raw unfiltered Snapchat photo of [brief_object_description]\n\n            For wider scenic shots, use this format:\n            IMG_1018.PNG: dull neutral toned natural colored Snapchat photo of [brief_scene_description]\n\n            The description should be concise (2-8 words) and focus on the most relevant aspect of the slide content "{{slideText}}".\n             If an object is not generic, reference a specific brand name (e.g., "Peloton bike", "NutriBullet blender"). \n             -Do not include faces, phones, mirrors, or any focused text unless it\'s a brand name. \n             For standalone objects, add "--no people" after the end of the prompt.\n            - DO not include screenshots\n            - Do not include any people or faces\n            - Text, handwriting, etc.\n            - Do not generate anything related to people or skin\n\n            End the prompt with "for Flickr blog 2015, 2016, 2017. Snapchat blog circa 2015".\n\n            Examples prompts to use:\n            IMG_1018.PNG: quickly taken raw unfiltered Snapchat photo of an apple on napkin in a wellness center for Flickr blog 2015, 2016, 2017. Snapchat blog circa 2015 --no people, NONE\n            IMG_1018.PNG: Snapchat photo of a cup of coffee on gym counter for Flickr blog 2015, 2016, 2017. Snapchat blog circa 2015 \n            IMG_1018.PNG: quickly taken unfiltered Snapchat photo of a yoga mat in yoga studio for Flickr blog 2015, 2016, 2017. Snapchat blog circa 2015 --no people, NONE\n            IMG_1018.PNG: Snapchat photo of free weights and water bottle in health food store for Flickr blog 2015, 2016, 2017. Snapchat blog circa 2015\n          ',
//                             format: {
//                                 contentType: "text",
//                                 textStyle: "background",
//                                 textColor: "#000000",
//                                 backgroundColor: "#ffffff"
//                             }
//                         },
//                         bait: {
//                             text: 'Create one surprising health tip with comment bait about {{slideshowTopic}} and {{specificName}} in your authentic voice:\n\n        IMPORTANT: In 20 words or less\n        IMPORTANT: ONLY use 1 slang word OR 1 abbreveation for all the sentences\n\n        REQUIREMENTS:\n        - Health tip must be NO MORE than 12 words\n        - Include a call to action for comments\n        - Make a free claim that viewers can get by commenting\n        - Add line break before comment line\n        - Do NOT use emojis\n        - Do NOT include people or faces\n        - Do NOT write about green tea\n        - Do NOT start with "Eating," "Drinking," or similar words\n        - Do not end the last sentence with a period\n        - Do NOT write about these topics: {{usedText}}\n        - ONLY write in english\n\n\n        - MUST INCLUDE:\n        - ONLY write in english\n        - A specific claim/result\n        - Free solution offered\n        - Comment trigger word\n        - Promise to DM/send solution\n\n        {{#if persona.ageGroup === "GENZ"}}\n        REQUIREMENTS:\n        - MUST write everything in lowercase\n        - Use GenZ health slang naturally (hits different, main character energy)\n        - Use text abbreviations sparingly (ngl, tbh)\n        - Make it sound like a viral secret\n        - Use minimal punctuation\n\n        Examples:\n        - this diy face mask cleared my skin in three days and works overnight\n\n        comment GLOW for the secret recipe ill dm u \n        free recipe that clears skin overnight\n        comment GLOW to receive \n\n        - my metabolism hack helped me get shredded in two weeks\n\n        drop SHRED and ill send u the exact method\n        free metabolism boosting guide\n        comment SHRED for the routine\n        {{/if}}\n\n        {{#if persona.ageGroup === "MILLENNIAL"}}\n        REQUIREMENTS:\n        - Mix wellness and casual tones\n        - Use millennial phrases (game-changer, obsessed)\n        - Focus on quick transformation\n        - Can use CAPS for emphasis\n\n        Examples:\n        - This 5-minute morning routine LITERALLY doubled my energy levels instantly\n\n        Comment ENERGY and I\'ll DM you my secret formula\n        Free energy-boosting guide\n        Drop ENERGY to receive\n\n        - My natural sleep remedy knocked out insomnia in three days \n\n        Comment SLEEP for my exact recipe\n        Free sleep solution that works in 3 days\n        Drop SLEEP for the guide\n        {{/if}}\n\n        {{#if persona.ageGroup === "BOOMER"}}\n        REQUIREMENTS:\n        - Use traditional wellness language\n        - Focus on practical health solutions\n        - Maintain credible tone\n        - Can use CAPS for emphasis\n\n        Examples:\n        - Simple kitchen ingredients relieved joint pain completely within days\n\n        Comment RELIEF for detailed instructions\n        Free natural pain relief guide\n        Drop RELIEF to receive\n\n        - Natural remedy improved blood pressure readings without medication\n\n        Comment BP for complete information\n        Free blood pressure improvement guide\n        Drop BP for the solution\n        {{/if}}\n\n        Use these examples as reference:\n        {{exampleBait}}\n\n        IMPORTANT: ONLY use 1 slang word OR 1 abbreveation for all the sentences\n\n        IMPORTANT: Return one health tip with complete comment bait structure that matches the demographic voice of a {{personaRace}} {{personaAge}} {{personaGender}} and clearly outlines the free solution through commenting      \n        ',
//                             image: 'Based on the following slide content: "{{slideText}}", generate a concise health-related image prompt. \n            Choose randomly between a close-up shot of an object or a wider scene.\n            The image prompt should always focus on the outcome of the slide content or the second half.\n\n            For example: "Listening to sound baths daily will boost your productivity at work". The focus for the prompt would be something to do with "productivity and work"            \n\n            For close-ups, use this format:\n            IMG_1018.PNG: quickly taken raw unfiltered Snapchat photo of [brief_object_description]\n\n            For wider scenic shots, use this format:\n            IMG_1018.PNG: dull neutral toned natural colored Snapchat photo of [brief_scene_description]\n\n            The description should be concise (2-8 words) and focus on the most relevant aspect of the slide content "{{slideText}}".\n             If an object is not generic, reference a specific brand name (e.g., "Peloton bike", "NutriBullet blender"). \n             -Do not include faces, phones, mirrors, or any focused text unless it\'s a brand name. \n             For standalone objects, add "--no people" after the end of the prompt.\n            - DO not include screenshots\n            - Do not include any people or faces\n            - Text, handwriting, etc.\n            - Do not generate anything related to people or skin\n\n            End the prompt with "for Flickr blog 2015, 2016, 2017. Snapchat blog circa 2015".\n\n            Examples:\n            IMG_1018.PNG: quickly taken raw unfiltered Snapchat photo of an apple on napkin in a wellness center for Flickr blog 2015, 2016, 2017. Snapchat blog circa 2015 --no people, NONE\n            IMG_1018.PNG: Snapchat photo of a cup of coffee on gym counter for Flickr blog 2015, 2016, 2017. Snapchat blog circa 2015 \n            IMG_1018.PNG: quickly taken unfiltered Snapchat photo of a yoga mat in yoga studio for Flickr blog 2015, 2016, 2017. Snapchat blog circa 2015 --no people, NONE\n            IMG_1018.PNG: Snapchat photo of free weights and water bottle in health food store for Flickr blog 2015, 2016, 2017. Snapchat blog circa 2015\n          ',
//                             format: {
//                                 contentType: "text",
//                                 textStyle: "background",
//                                 textColor: "#000000",
//                                 backgroundColor: "#ffffff"
//                             }
//                         },
//                         cta: {
//                             text: 'Create 3 variations of a health-focused call-to-action in 20 words or less about {{productName}} in your authentic voice:\n\n        IMPORTANT: ONLY use 1 slang word OR 1 abbreveation for all 3 sentences\n\n        REQUIREMENTS:        \n        - IMPORTANT: Write in 20 words or less\n        - Must naturally mention {{productName}} and what it does: {{productDescription}}\n        - Make it feel like an insider tip from a health expert\n        - Always end with "link in bio" or "check link in bio"\n        - Should be written from the perspective of a {{personaRace}} {{personaAge}} {{personaGender}}\n        - Do NOT use quotes, brackets, or hashtags\n        - Do not end the last sentence with a period\n        - Do NOT write about green tea\n        - Do NOT start with "Eating," "Drinking," or similar words\n        - Do NOT use any of these topics: {{usedText}}\n        - ONLY write in english\n\n        {{#if persona.ageGroup === "GENZ"}}\n        REQUIREMENTS:\n        - MUST write everything in lowercase\n        - Use GenZ health slang naturally (ngl, lowkey, rn, idk, bet, sus, lit, no cap, tbh)\n        - Use text abbreviations (n, bc, tho, idk, rn, tbh, ngl)\n        - Make it sound like a wellness secret\n        - Use minimal punctuation\n\n        Examples:\n        - ngl my skin was so mid until i found this miracle supplement link in bio\n        - lowkey discovered why all the fit girlies look so good n its this product check link in bio\n        - everyone at the gym keeps asking about my glow up its bc of this link in bio\n        {{/if}}\n\n        {{#if persona.ageGroup === "MILLENNIAL"}}\n        REQUIREMENTS:\n        - Mix wellness and casual tones\n        - Use millennial phrases (literally, actually, game-changer)\n        - Focus on transformation and results\n        - Can use CAPS for emphasis\n\n        Examples:\n        - This supplement LITERALLY transformed my energy levels and I\'m obsessed check link in bio\n        - My wellness routine was stuck until this product changed everything link in bio\n        - Found the actual secret to looking refreshed after no sleep check link in bio\n        {{/if}}\n\n        {{#if persona.ageGroup === "BOOMER"}}\n        REQUIREMENTS:\n        - Use traditional wellness language\n        - Focus on health benefits and results\n        - Maintain credible, professional tone\n        - Can use CAPS for emphasis\n\n        Examples:\n        - This natural supplement improved my daily vitality tremendously check link in bio\n        - Discovered a remarkable solution for maintaining healthy joints link in bio\n        - After decades of trying everything, this wellness product changed everything link in bio\n        {{/if}}\n\n        Use these examples as reference:\n        {{exampleCta}}\n\n        IMPORTANT: ONLY use 1 slang word OR 1 abbreveation for all the 3 call-to-action sentences\n\n        IMPORTANT: Return 3 unique CTAs that incorporate {{productName}} naturally, feel like insider health tips, and match the demographic voice of a {{personaRace}} {{personaAge}} {{personaGender}}',
//                             image: 'Based on the following slide content: "{{slideText}}", generate a concise health-related image prompt. \n            Choose randomly between a close-up shot of an object or a wider scene.\n            The image prompt should always focus on the outcome of the slide content or the second half.\n\n            For example: "Listening to sound baths daily will boost your productivity at work". The focus for the prompt would be something to do with "productivity and work"            \n\n            For close-ups, use this format:\n            IMG_1018.PNG: quickly taken raw unfiltered Snapchat photo of [brief_object_description]\n\n            For wider scenic shots, use this format:\n            IMG_1018.PNG: dull neutral toned natural colored Snapchat photo of [brief_scene_description]\n\n            The description should be concise (2-8 words) and focus on the most relevant aspect of the slide content "{{slideText}}".\n             If an object is not generic, reference a specific brand name (e.g., "Peloton bike", "NutriBullet blender"). \n             -Do not include faces, phones, mirrors, or any focused text unless it\'s a brand name. \n             For standalone objects, add "--no people" after the end of the prompt.\n            - DO not include screenshots\n            - Do not include any people or faces\n            - Text, handwriting, etc.\n            - Do not generate anything related to people or skin\n\n            End the prompt with "for Flickr blog 2015, 2016, 2017. Snapchat blog circa 2015".\n\n            Examples:\n            IMG_1018.PNG: quickly taken raw unfiltered Snapchat photo of an apple on napkin in a wellness center for Flickr blog 2015, 2016, 2017. Snapchat blog circa 2015 --no people, NONE\n            IMG_1018.PNG: Snapchat photo of a cup of coffee on gym counter for Flickr blog 2015, 2016, 2017. Snapchat blog circa 2015 \n            IMG_1018.PNG: quickly taken unfiltered Snapchat photo of a yoga mat in yoga studio for Flickr blog 2015, 2016, 2017. Snapchat blog circa 2015 --no people, NONE\n            IMG_1018.PNG: Snapchat photo of free weights and water bottle in health food store for Flickr blog 2015, 2016, 2017. Snapchat blog circa 2015\n          ',
//                             format: {
//                                 contentType: "text",
//                                 textStyle: "background",
//                                 textColor: "#000000",
//                                 backgroundColor: "#ffffff"
//                             }
//                         }
//                     }
//                 },
//                 travel: {
//                     topic: {
//                         text: 'Generate a {{tone}} and highly controversial one-sentence story topic from the perspective of {{specificName}} that highlights a major personal event leading to a life-changing decision.\n      \n      Use the SAME EXACT country from this sentence: {{specificName}}\n\n      Examples:\n      - "My dad killed my mom at the end of 2019, so I moved to Italy to start a new life \uD83C\uDDEE\uD83C\uDDF9. Here’s why it was the best decision I’ve ever made."\n      - "Just 3 days after my boyfriend died, I moved to Italy to start a new life \uD83C\uDDEE\uD83C\uDDF9. Here’s why I’m never coming back to the US…"\n      - "My husband physically abused me for 12 years, so I moved to Iceland to start a new life \uD83C\uDDEE\uD83C\uDDF8. Here’s why I’ll never come back to America."\n      - "Just two days after both my parents disowned me for being gay, I moved to Germany \uD83C\uDDE9\uD83C\uDDEA. Here’s why I’m never coming back…"\n      The topic should focus on a personal event (e.g., death, relationship breakdown, trauma, abuse) followed by the person moving to a new country and briefly mention why they’ll never go back.\n      Return one sentence that captures the essence of this controversial event.\n      '
//                     },
//                     slides: {
//                         hook: {
//                             text: 'Write 3 variations of moving to {{specificName}} in your authentic voice:\n\n        Requirements:\n        - Write the sentence in 20 words or less:  \n        - Always end with "Here\'s why I\'m not coming back..." (ALWAYS end with ...)\n        - Should be written from the perspective of a {{personaRace}} {{personaAge}} {{personaGender}} BUT make sure it is all english\n        - Do not end the last sentence with a period\n        - IMPORTANT: ONLY write in english\n\n        {{#if persona.ageGroup === "GENZ"}}\n        REQUIREMENTS:\n        - MUST write everything in lowercase\n        - Use GenZ slang naturally but do not overuse it (do not use "fr") (ngl, lowkey, rn, idk, bet, sus, lit, no cap, tbh, vibe)\n        - Use text abbreviations (n, bc, tho, idk, rn, tbh, ngl, smh, brb, ily)\n        - Make it sound serious and dramatic        \n        - Use minimal punctuation\n\n        Examples of real hooks:\n        - my manager was so toxic i literally moved to greece n never looked back\n        - not me getting dumped and moving to paris but like actually tho\n        - yall my life was so mid until i moved to italy and now im living\n        {{/if}}\n  \n        {{#if persona.ageGroup === "MILLENNIAL"}}\n        Examples of real hooks:\n        - That corporate life wasn\'t it, so I chose Bali instead ✨\n        - From 60-hour weeks to sunset walks in Greece. Plot twist! \n        - Living that Italian villa life because burnout isn\'t cute \uD83D\uDC85\n        {{/if}}\n  \n        {{#if persona.ageGroup === "BOOMER"}}\n        Examples of real hooks:\n        - Found my true purpose in Portugal after retirement.\n        - A new chapter began in Switzerland, far from familiar shores.\n        - Life\'s greatest adventures start when you least expect them.\n        {{/if}}\n        \n        IMPORTANT: ONLY use 1 slang word OR 1 abbreveation for each of the 3 hooks/sentences\n\n        Base story: {{slideshowTopic}}\n        ',
//                             image: 'Create a portrait of {{personaName}}, a {{personaAge}} year old {{race}} {{gender}} who moved to {{specificName}}.\n  \n        Start the prompt with:\n        "IMG_1018.PNG: "\n  \n        Character Description:\n        - {{personaAge}} year old {{race}} {{gender}}\n        - Dress style reflecting {{personaBackground}}\n        - Expression matching {{personaTone}} personality\n        - Professional but approachable appearance\n  \n        Photo Composition:\n        - Head MUST touch absolute top edge of frame - NO space above\n        - Show from mid-chest up\n        - Shoulders span the width\n        - Clear background showing {{specificName}} context\n        - Natural, soft lighting\n        - Professional portrait quality\n        \n        Setting Details:\n        - Environment should reflect {{personaLocation}}\n        - Include subtle cultural elements of {{specificName}}\n        - Background should be slightly defocused but recognizable\n        - Show authentic local architecture or scenery\n  \n        Technical Specifications:\n        - Sharp focus on subject\n        - High contrast, vivid colors\n        - Professional lighting\n        - NO space above head\n        - Background visible in lower portion\n  \n        End with:\n        "on flickr blog 2015, 2016, 2017. Snapchat blog circa 2015."',
//                             format: {
//                                 contentType: "text",
//                                 textStyle: "background",
//                                 textColor: "#000000",
//                                 backgroundColor: "#ffffff"
//                             }
//                         },
//                         controversy: {
//                             text: "",
//                             image: "",
//                             format: {
//                                 contentType: "text"
//                             }
//                         },
//                         filler: {
//                             text: '\n        DO NOT write about any of these topics of use the same phrasing as the sentences:\n        {{usedText}}                     \n        \n      IMPORTANT: The sentences should be about things to do in the country OR based around all their interests AND things they can do in the country: {{personaInterests}} and background: {{personaBackground}} (DO NOT make them all based on the country or all based on their interests, choose a mix)\n\n      REQUIREMENTS:\n      - Write the sentence in 15 words or less      \n      - Create 4 specific sentences about life in {{specificName}} exactly how you\'d post it: (THEY SHOULD BE DIFFERENT FROM EACH OTHER and ABOUT A DIFFERENT TOPIC).         \n      - Each of the 4 sentences should have a different structure and sound\n      - DO NOT start each sentence with the same words\n      - Make sure each sentence is different from the previous sentences: {{usedText}}      \n      - DO NOT use any cliche phrases, write like a normal human would\n      - Do not end the last sentence with a period\n      - DO NOT use any colons or semicolons\n      - You can use CAPS to emphasize emotion on words\n      - DO NOT begin the sentence with the countries name or "the"\n      - IMPORTANT: ONLY write in english\n      - IMPORTANT: ONE of the sentences should be about something VERY promising about moving to that country, here are good examples:\n        * the food here has no pestisides so nobody gets autoimmune diseases. My symptoms stopped fully after 1 month\n        * the women here are so beautiful and use traditional gender norms, always cooking for their husband\n        * the men here are REAL MEN. they dont try to sleep with you on the first date and always pay for your dinner + bring flowers\n\n      {{#if persona.ageGroup === "GENZ"}}\n      REQUIREMENTS:\n      - MUST write everything in lowercase\n      - Naturally use GenZ slang but do not overuse it (Do NOT use words like "fr" or "vibe") (DO NOT overuse it in every sentence) (ngl, lowkey, rn, idk, bet, sus, lit, no cap, tbh, vibe)\n      - Naturally use text abbreviations but do not overuse it (DO NOT overuse it in every sentence) (bc, tho, idk, rn, tbh, ngl, smh, brb, ily)\n      - Use minimal punctuation\n\n      Examples of real observations:\n      - the gelato here lowkey changed my life ngl\n      - no bc why is every cafe here literally perfect tho\n      - this view rn is giving main character energy \n      {{/if}}\n\n      {{#if persona.ageGroup === "MILLENNIAL"}}\n      REQUIREMENTS:\n      - Mix proper and casual writing\n      - Use millennial phrases (literally, I can\'t even, actually)\n      - Add relevant emojis (✨, \uD83D\uDC85, \uD83C\uDF0A)\n      - Focus on life changes and growth\n\n      Examples:\n      - That corporate life wasn\'t it, so I chose Bali instead ✨\n      - From 60-hour weeks to sunset walks in Greece. Plot twist! \n      - Living that Italian villa life because burnout isn\'t cute \uD83D\uDC85\n      {{/if}}\n\n      {{#if persona.ageGroup === "BOOMER"}}\n      REQUIREMENTS:\n      - Use proper grammar and punctuation\n      - Write formally and traditionally\n      - No slang or emojis\n      - Focus on wisdom and experience\n\n      Examples:\n      - Following my spouse\'s passing, I embraced a fresh start in Portugal.\n      - Trading my business success for a simpler life among Swiss mountains.\n      - Life\'s greatest adventures start when you least expect them.\n      {{/if}}\n\n      Make sure each sentence is diffrent from the prior: \n      {{usedText}}\n\n      Make sure to reference these examples:\n      {{exampleFiller}}      \n\n      IMPORTANT: ONLY use 1 slang word OR 1 abbreveation for all the 4 sentences\n\n      IMPORTANT: Return 4 sentences that each sentence that each have a different structure and sound/read different and topic. \n      ',
//                             image: 'Create an atmospheric shot of {{personaName}}\'s life in {{specificName}}.\n  \n        Prompt Structure:\n        Scene Type - authentic, unpolished photo\n        Subject - daily life detail from {{personaInterests}}\n        Location - genuine {{specificName}} setting\n  \n        Start with:\n        IMG_1018.PNG: a quickly taken raw unfiltered Snapchat photo of\n  \n        Choose format based on content:\n        For Objects:\n        [cultural object] in {{specificName}} setting\n        \n        For Scenes:\n        {{specificName}} [authentic location detail]\n  \n        SETTING REQUIREMENTS:\n        - Natural, imperfect lighting\n        - Real-world wear and details\n        - Casual, unplanned composition\n        - Include local character\n        - Show everyday elements\n        - Capture authentic atmosphere\n  \n        COMPOSITION RULES:\n        - Focus on genuine details\n        - Include context clues about {{specificName}}\n        - Keep lighting natural\n        - Show real environment\n        - Avoid perfect staging\n        - Include modern life elements\n        - Maintain authentic mess\n        - No people or faces\n        - No phones or mirrors\n        - Minimal text, only authentic signage\n  \n        End with:\n        "for flickrr blog 2007, 2008, 2009. Blog 2007. --no people, NONE --no text"\n  \n        Base the image on this personal observation: {{slideText}}',
//                             format: {
//                                 contentType: "text",
//                                 textStyle: "background",
//                                 textColor: "#000000",
//                                 backgroundColor: "#ffffff"
//                             }
//                         },
//                         bait: {
//                             text: '\n        Share one thing about life in {{specificName}} that would make others want to be there:\n\n        If you mention the country name make sure the name is consistent with the previous slides:\n        {{usedText}}\n\n            REQUIREMENTS:\n            - IMPORTANT: ONLY use 1 slang word OR 1 abbreveation for the entire slide/all sentences\n            - Must be 18 words or less\n            - Should be written from the perspective of a {{personaRace}} {{personaAge}} {{personaGender}} \n            - Sentence should mention how amazing the place is\n            - Then ask for a comment with a specific keyword\n            - Promise to make a video or send information tomorrow\n            - Can use + follow or and follow\n            - Can use ellipsis ...\n            - Keep it conversational and enthusiastic\n            - ALWAYS add line break before the call to action or words like "Comment" or "COMMENT"\n            - Make sure it aligns with "{{slideshowTopic}}" and "{{usedHook}}"\n            - Do not end the last sentence with a period\n            - You can use CAPS to emphasize emotion \n            - IMPORTANT: ONLY write in english\n\n            {{#if persona.ageGroup === "GENZ"}}\n            REQUIREMENTS:\n            - MUST write everything in lowercase\n            - Use GenZ slang naturally but do not overuse it (ngl, lowkey, rn, idk, bet, sus, lit, no cap, tbh, vibe)\n            - Use text abbreviations (n, bc, tho, idk, rn, tbh, ngl, smh, brb, ily)\n            - Make it sound casual and dramatic        \n            - Use minimal punctuation\n\n            Examples of real CTAs:\n            - italy is legit the best place to live fr so if u wanna visa guide lmk\n            - yall, bali is peak happiness lowkey… comment bali if u wanna know how to move here\n            - no cap greece changed my life… hit me up if u wanna hear why\n            {{/if}}\n\n            {{#if persona.ageGroup === "MILLENNIAL"}}\n            Examples of real CTAs:\n            - Spain is where it’s at. Zero regrets moving here. Comment Spain if you need a guide ✨\n            - Moving to Japan after the divorce was the best choice. Comment Japan and I’ll share how!\n            - Amalfi sunsets are my therapy. If you need tips on how to move here, let me know \uD83C\uDF0A\n            {{/if}}\n\n            {{#if persona.ageGroup === "BOOMER"}}\n            Examples of real CTAs:\n            - Portugal gave me a second life. Comment Portugal if you’re curious about starting over here.\n            - Switzerland’s simple life is unmatched. Want to know how we did it? Reach out.\n            - After 35 years in the US, Italy is home. Comment Italy and I’ll share why.\n            {{/if}}\n\n            IMPORTANT: ONLY use 1 slang word OR 1 abbreveation for the entire slide/all sentences\n\n            Base story: {{slideshowTopic}}\n        ',
//                             image: 'Create an atmospheric scene from {{personaName}}\'s life in {{specificName}}.\n  \n        Use the EXACT name of the country in the description.\n        Match the scene to {{personaBackground}} and {{personaInterests}}.\n  \n        Prompt Structure:\n        Scene Type - candid, unfiltered\n        Core Subject - authentic local detail\n        Setting - genuine {{specificName}} location\n  \n        Choose format based on content:\n        For Personal Items:\n        IMG_1018.PNG: quickly taken raw photo of [local item] in {{specificName}}\n  \n        For Locations:\n        IMG_1018.PNG: candid unfiltered photo of {{specificName}} [location detail]\n  \n        COMPOSITION REQUIREMENTS:\n        - Natural lighting\n        - Real-world imperfections\n        - Casual framing\n        - Local character\n        - Daily life details\n        - Authentic atmosphere\n  \n        End with:\n        "for flickrr blog 2007, 2008, 2009. Blog 2007. --no people, NONE --no text"\n  \n        Base the image on this CTA content: {{slideText}}',
//                             format: {
//                                 contentType: "text",
//                                 textStyle: "background",
//                                 textColor: "#000000",
//                                 backgroundColor: "#ffffff"
//                             }
//                         },
//                         cta: {
//                             text: '\n        Share a product that changed your life in {{specificName}}:\n\n\n        If you mention the country name make sure the name is consistent with the previous slides:\n        "{{usedText}}"\n\n            REQUIREMENTS:\n            - Write the sentence in 15 words or less\n            - Should be written from the perspective of a {{personaRace}} {{personaAge}} {{personaGender}} \n            - Make sure it aligns with {{productName}} and {{productDescription}}\n            - Must be 15 words or less\n            - Start with "People here" or "Everyone here" or similar\n            - Mention how locals specifically use the product\n            - Must include either (always have a line break before this) "(link in bio)" or "(I got mine on Amazon) or "Check link it bio" or "(Link in bio)"\n            - Keep focus on natural/traditional/local usage\n            - Often contrasts with typical American products\n            - Do NOT write about anything that could include people\n            - Do not end the last sentence with a period\n            - You can use CAPS to emphasize emotion\n            - IMPORTANT: ONLY write in english\n\n          {{#if persona.ageGroup === "GENZ"}}\n          REQUIREMENTS:\n          - MUST write everything in lowercase\n          - Use GenZ slang naturally but do not overuse it (ngl, lowkey, rn, idk, bet, sus, lit, no cap, tbh, vibe)\n          - Use text abbreviations (n, bc, tho, idk, rn, tbh, ngl, smh, brb, ily)\n          - Make it sound casual and dramatic        \n          - Use minimal punctuation\n\n          Examples of real CTAs but make them better:\n          - this sunscreen is my bff fr... saves me from the greek sun lowkey (link in bio)\n          - no bc these italian sandals slap... never gonna wear american brands again (link in bio)\n          - greece coffee maker changed my mornings... american ones just don\'t compare no cap (link in bio)\n          {{/if}}\n\n          {{#if persona.ageGroup === "MILLENNIAL"}}\n          Examples of real CTAs but make them better:\n          - Spain’s market bags > any American one. Love mine for daily markets (link in bio) ✨\n          - That pasta maker changed my life. So worth it in Italy (link in bio) \uD83C\uDF5D\n          - Amalfi lemons need this juicer. No joke (link in bio) \uD83D\uDC9B\n          {{/if}}\n\n          {{#if persona.ageGroup === "BOOMER"}}\n          Examples of real CTAs but make them better:\n          - This Swiss knife has become indispensable here (link in bio)\n          - Our local bakery recommends this flour mill. A must-have (link in bio)\n          - Italian olive oil needs this bottle for freshness (link in bio)\n          {{/if}}\n\n          Make sure each sentence is different from the prior: {{usedText}}        \n          -----\n          IMPORTANT: ONLY use 1 slang word OR 1 abbreveation for each of the 3 call-to-action sentences\n          IMPORTANT: Return 3 unique CTAs that incorporate {{productName}} naturally,\n        ',
//                             image: 'Create a lifestyle product shot reflecting {{personaName}}\'s life in {{specificName}}.\n  \n        Product context: {{productName}}\n        Setting: {{personaLocation}}\n        Style: Match {{personaBackground}} and {{personaInterests}}\n  \n        Prompt Structure:\n        Scene Type - authentic, casual shot\n        Product Context - natural placement\n        Local Setting - genuine {{specificName}} environment\n  \n        For Product Shots:\n        IMG_1018.PNG: quickly taken photo of [product] in {{specificName}} setting\n  \n        For Context Shots:\n        IMG_1018.PNG: candid photo of {{specificName}} [location] with [product]\n  \n        REQUIREMENTS:\n        - Natural lighting\n        - Real environment\n        - Casual placement\n        - Local context\n        - Authentic details\n        - No perfect staging\n  \n        End with:\n        "for Flickr blog 2020, 2021, 2022. Blog 2020 --no people, NONE --no text"\n  \n        Base the image on: {{slideText}}',
//                             format: {
//                                 contentType: "text",
//                                 textStyle: "background",
//                                 textColor: "#000000",
//                                 backgroundColor: "#ffffff"
//                             }
//                         }
//                     }
//                 },
//                 weight_short: {
//                     topic: {
//                         text: "Generate a story topic from the perspective of someone who has lost a drastic amount of weight. \n      The topic should be genuine, wholesome, funny, and relatable. The topic should be a timeline or topic.    \n\n      For example:\n      - weight loss journey over one year >>>\n      - going from people laughing at me to people staring at me...\n      "
//                     },
//                     slides: {
//                         hook: {
//                             text: 'Create 3 different hooks in the same pattern (15 words or less) that follows one of these patterns:\n\n        1. Simple weight number with arrow:\n          - "225 lbs >>>"\n          - "165 lbs"\n          - "Start 203 lbs"\n\n        2. Question/Statement format:\n          - "wanna know how skinny people stay skinny AND eat whatever they want?"\n          - "POV you tried the weight loss hack from that one TikTok and this happened"\n\n        3. Weight with trust phrase:\n          - "154 lbs \n just trust me"\n          - "You\'re walking to lose weight? That will never work, stupid! \n 198 lbs"\n\n        Guidelines:\n        - Keep it extremely short and impactful\n        - Always use Imperial System: lbs, feet, inches\n        - Can use these formats:\n          * Just the weight with arrows ("225 lbs >>>")\n          * Weight with date ("May 2024: 185 lbs")\n          * Question about weight loss\n          * POV statement\n          * Weight with trust phrase\n        - Can use >>> or ... at the end\n        - Can use \n for line breaks\n        - No colons except in dates\n        - No semicolons\n        - Do not end the last sentence with a period\n        - No emojis\n\n        Approved styles:\n        - "230 lbs"\n        - "Start 203 lbs"\n        - "154 lbs \n just trust me"\n        - "first they laugh"\n        - "May 2024: 185 lbs"\n\n        DO NOT:\n        - Write long explanatory sentences\n        - Use complicated formatting\n        - Add unnecessary words\n        - Use periods at the end\n\n        Use these HOOK examples for reference:\n        "{{exampleHook}}"\n\n        The hook should relate to "{{slideshowTopic}}" while following these formats.\n        ',
//                             image: 'START WITH (DO NOT ADD ANYTHING ELSE BEFORE THIS):\n        IMG_1018.JPEG:\n\n        Use one of the following tags\n        If text shows beginning/before (mentions higher weight, start, or negative emotions):\n        - "sad depressed obese {{gender}} with double chin and round face"\n        - "unhappy obese overweight {{gender}} with visible belly fat"\n        - "exhausted fat {{gender}} with puffy cheeks and tired eyes"\n\n        CHOOSE SETTING & POSE (pick one):\n        Mirror Selfie Format:\n        - "taking mirror selfie in minimalist room, phone covering face"\n        - "gym mirror selfie with phone covering face, room, equipment in background"\n        - "bathroom mirror picture with phone blocking face, white room, visible"\n        - "changing room mirror selfie with clothing racks in background"\n        - "retail store mirror selfie with clothing displays visible"\n        - "home office mirror selfie with desk and chair visible"\n        - "walk-in closet mirror selfie with clothes visible"\n        - "hotel room mirror selfie with generic decor visible"\n        - "spa locker room mirror selfie with wooden benches visible"\n        - "fitting room mirror selfie with curtain partially visible"\n\n        Car Selfie Format:\n        - "quick selfie taken in car front seat, seatbelt visible"\n        - "casual car selfie with natural lighting through window"\n        - "candid selfie in parked car with dashboard visible"\n        - "evening car selfie with sunset lighting through window"\n        - "morning car selfie with soft natural light"\n        - "parked car selfie showing side mirror view"\n\n        Indoor Lifestyle Format:\n        - "kitchen counter reflection with appliances visible"\n        - "living room selfie with couch and decor visible"\n        - "home gym corner with basic equipment visible"\n        - "bedroom doorway shot with bed visible"\n        - "stairwell landing with railing visible"\n        - "apartment hallway with neutral walls visible"\n        - "laundry room with washer/dryer visible"\n        - "study room with bookshelf background"\n\n        Fitness Environment Format:\n        - "locker room full-body shot with lockers behind"\n        - "gym entrance selfie with logo-free wall"\n        - "workout area with machines in background"\n        - "stretching area with yoga mats visible"\n        - "cardio section with treadmills distant"\n        - "weight room with equipment racks visible"\n        - "studio room with wooden floors visible"\n        - "pool area with water glimpse in background"\n\n        Professional Setting Format:\n        - "office bathroom mirror with clean counters"\n        - "break room with vending machines distant"\n        - "conference room glass reflection"\n        - "elevator mirror with metal doors"\n        - "office corridor with neutral walls"\n        - "workplace restroom with stall doors visible"\n        - "building lobby with seating area visible"\n        - "corporate gym with basic equipment visible"\n\n        ALWAYS INCLUDE:\n        - Basic outfit: "wearing fitted long-sleeve athletic jacket and leggings"\n        - No face: "face covered by phone" or "face partially cropped"        \n        - Natural pose: "casual stance" or "relaxed position" (IMPORTANT: The photo should be candid photo that looks natural and casual)\n        - Basic background: "simple interior", "bed room", "closet", "car", "gym bathroom", "changing room"\n        - Always include a photo of the persons full body from head to toe\n        - If you mention a phone in the prompt say "black iPhone"\n        - The background should be in a specific setting (never a single color or minimal) that fits into the theme of {{specificName}}\n\n        END WITH (DO NOT ADD ANYTHING ELSE AFTER THIS):\n        for flickrr blog 2020, 2021, 2022. Blog 2020\n\n        EXAMPLES FROM SUCCESSFUL IMAGES:\n        IMG_1018.JPEG: A snapchat mirror picture of a ugly fat obese {{gender}} in a minimalist room. Their phone is covering their face. They are wearing a fitted long-sleeve athletic jacket and blue leggings for flickrr blog 2020, 2021, 2022. Snapchat blog 2020\n        IMG_1018.JPEG: A snapchat mirror picture of a sad fat obese {{gender}} in a minimalist room. Their phone is covering their face. They are wearing a fitted long-sleeve athletic jacket and blue leggings for flickrr blog 2020, 2021, 2022. Blog 2020\n        IMG_1018.JPEG: snapchat full body mirror picture ugly fat obese one {{gender}} in gym clothes on flickrr blog 2020, 2021, 2022. Blog 2020\n        IMG_1018.JPEG: single Snapchat image of a fat  obese {{gender}} standing outdoors near a scenic water body during sunset for Flickr blog 2020, 2021, 2022. Blog 2020.\n\n        ENSURE:\n        - Maintain realistic body proportions\n        - Use natural lighting\n        - Include basic modern clothing\n        - Avoid specific brands or logos\n        ',
//                             format: {
//                                 contentType: "text",
//                                 textStyle: "background",
//                                 textColor: "#000000",
//                                 backgroundColor: "#ffffff"
//                             }
//                         },
//                         controversy: {
//                             text: "",
//                             image: "",
//                             format: {
//                                 contentType: "text"
//                             }
//                         },
//                         filler: {
//                             text: 'Create ONE short sentence (8 words or less) that follows these patterns:\n\n        Make sure the pattern is consistent with the prior sentences, make sure if you mention weight that it is always less than the previous ones: \n        "{{usedText}}"\n\n        1. Single weight number: "132 lbs"\n        2. Simple time phrase: "3 weeks later"\n        3. Short response with weight: "okay \n 137 lbs"\n        4. Just numbers with date: "June 2024 154 lbs"\n\n        Guidelines:\n        - Must be extremely short (preferably 1-4 words)\n        - Always use Imperial System like lbs, feet, inches\n        - Can use these formats:\n          * Just the weight number (eg "165 lbs")\n          * Time + weight (eg "June 2024 172 lbs")\n          * Simple response + weight ("okay \n 137 lbs")\n          * Time phrase ("3 weeks later")\n        - No colons or semicolons\n        - Do not end the last sentence with a period\n        - Can include \n for line breaks\n        - Keep it minimal and impactful\n\n        Approved styles:\n        - "132 lbs"\n        - "165 lbs"\n        - "3 weeks later"\n        - "June 2024 154 lbs"\n        - "okay \n 137 lbs"\n        - "you\'ll be fine \n 132 lbs"\n\n        DO NOT:\n        - Write long sentences\n        - Use "tried X but didn\'t work" format\n        - Use complicated formatting\n        - Add unnecessary words\n\n        DO NOT write about any of these topics:\n        "{{usedText}}"\n\n        Use these FILLER examples for reference:\n        "{{exampleFILLER}}"\n        ',
//                             image: 'START WITH (DO NOT ADD ANYTHING ELSE BEFORE THIS):\n        IMG_1018.JPEG:\n\n        Use one of the following tags\n        If text shows after/success (mentions lower weight, progress, or positive emotions):\n        - "lean fit {{gender}} with defined jawline and confident smile"\n        - "athletic toned {{gender}} with flat stomach and healthy glow"\n        - "energetic slim {{gender}} with bright eyes and defined features"\n\n        CHOOSE SETTING & POSE (pick one):\n        Mirror Selfie Format:\n        - "taking mirror selfie in minimalist room, phone covering face"\n        - "gym mirror selfie with phone covering face, room, equipment in background"\n        - "bathroom mirror picture with phone blocking face, white room, visible"\n        - "department store changing room mirror selfie, clothing racks visible"\n        - "bedroom full-length mirror selfie, unmade bed in background"\n        - "hotel room mirror selfie, generic hotel decor visible"\n\n        Car Selfie Format:\n        - "quick selfie taken in car front seat, seatbelt visible"\n        - "casual car selfie with natural lighting through window"\n        - "candid selfie in parked car with dashboard visible"\n\n        Home Setting Format:\n        - "standing in doorway of walk-in closet, clothes visible behind"\n        - "living room selfie with couch and TV visible in background"\n        - "laundry room mirror selfie, washer/dryer visible"\n        - "kitchen progress picture with countertops and appliances visible"\n\n        Outdoor/Fitness Format:\n        - "gym locker room full-body shot, lockers in background"\n        - "outdoor patio selfie with garden furniture visible"\n        - "apartment gym selfie with basic equipment visible"\n        - "outdoor walking trail selfie with nature backdrop"\n\n        Work Setting Format:\n        - "office bathroom mirror selfie, stall doors visible"\n        - "workplace break room mirror, vending machines visible"\n        - "elevator mirror selfie, metal doors reflecting"\n        - "empty conference room mirror shot, meeting table visible"\n\n        ALWAYS INCLUDE:\n        - Basic outfit: "wearing fitted long-sleeve athletic jacket and leggings"\n        - No face: "face covered by phone" or "face partially cropped"        \n        - Natural pose: "casual stance" or "relaxed position" (IMPORTANT: The photo should be candid photo that looks natural and casual)\n        - Basic background: "simple interior", "bed room", "closet", "car", "gym bathroom", "changing room"\n        - Always include a photo of the persons full body from head to toe\n        - If you mention a phone in the prompt say "black iPhone"\n        - The background should be in a specific setting (never a single color or minimal) that fits into the theme of {{specificName}}\n\n        END WITH (DO NOT ADD ANYTHING ELSE AFTER THIS):\n        for flickrr blog 2020, 2021, 2022. Blog 2020\n\n        EXAMPLES FROM SUCCESSFUL IMAGES:\n        IMG_1018.JPEG: A snapchat mirror picture of a ugly fat obese {{gender}} in a minimalist room. Their phone is covering their face. They are wearing a fitted long-sleeve athletic jacket and blue leggings for flickrr blog 2020, 2021, 2022. Snapchat blog 2020\n        IMG_1018.JPEG: A snapchat mirror picture of a sad fat obese {{gender}} in a minimalist room. Their phone is covering their face. They are wearing a fitted long-sleeve athletic jacket and blue leggings for flickrr blog 2020, 2021, 2022. Blog 2020\n        IMG_1018.JPEG: snapchat full body mirror picture ugly fat obese one {{gender}} in gym clothes on flickrr blog 2020, 2021, 2022. Blog 2020\n        IMG_1018.JPEG: single Snapchat image of a fat obese {{gender}} standing outdoors near a scenic water body during sunset for Flickr blog 2020, 2021, 2022. Blog 2020.\n\n        ENSURE:\n        - Maintain realistic body proportions\n        - Use natural lighting\n        - Include basic modern clothing\n        - Avoid specific brands or logos\n        ',
//                             format: {
//                                 contentType: "text",
//                                 textStyle: "background",
//                                 textColor: "#000000",
//                                 backgroundColor: "#ffffff"
//                             }
//                         },
//                         bait: {
//                             text: "",
//                             image: "",
//                             format: {
//                                 contentType: "text"
//                             }
//                         },
//                         cta: {
//                             text: 'Create ONE short sentence (8 words or less) that matches these patterns:\n\n        Make sure the pattern is consistent with the prior sentences, make sure if you mention weight that it is always less than the previous ones: \n        "{{usedText}}"\n\n        - "My secret"\n        - "This is how"\n        - "What I used"\n        - "Here\'s how"\n        - "I linked how in my bio"\n        - "learn how in my bio"\n        \n        Guidelines:\n        - Must be 10 words or less\n        - Always use Imperial System like lbs, feet, inches\n        - Make sure it aligns with "{{productName}}" and "{{productDescription}}"\n        - Do not use any punctuation except apostrophes\n        - Keep it extremely simple and direct\n        - Focus on revealing/sharing the method\n        - Can use these specific phrases:\n          * "my secret"\n          * "in my bio"\n          * "heres how"\n          * "this is how"\n          * "what I used"\n        \n        DO NOT write about any of these topics:\n        "{{usedText}}"\n        \n        Use these CTA examples for reference:\n        "{{exampleCTA}}"\n\n        Generate 3 different call to action variations\n        ',
//                             image: 'START WITH (DO NOT ADD ANYTHING ELSE BEFORE THIS):\n        IMG_1018.JPEG:\n\n        Use one of the following tags\n        If text shows after/success (mentions lower weight, progress, or positive emotions):\n        - "lean fit {{gender}} with defined jawline and confident smile"\n        - "athletic toned {{gender}} with flat stomach and healthy glow"\n        - "energetic slim {{gender}} with bright eyes and defined features"\n\n        CHOOSE SETTING & POSE (pick one):\n        Mirror Selfie Format:\n        - "taking mirror selfie in minimalist room, phone covering face"\n        - "gym mirror selfie with phone covering face, room, equipment in background"\n        - "bathroom mirror picture with phone blocking face, white room, visible"\n        - "department store changing room mirror selfie, clothing racks visible"\n        - "bedroom full-length mirror selfie, unmade bed in background"\n        - "hotel room mirror selfie, generic hotel decor visible"\n\n        Car Selfie Format:\n        - "quick selfie taken in car front seat, seatbelt visible"\n        - "casual car selfie with natural lighting through window"\n        - "candid selfie in parked car with dashboard visible"\n\n        Home Setting Format:\n        - "standing in doorway of walk-in closet, clothes visible behind"\n        - "living room selfie with couch and TV visible in background"\n        - "laundry room mirror selfie, washer/dryer visible"\n        - "kitchen progress picture with countertops and appliances visible"\n\n        Outdoor/Fitness Format:\n        - "gym locker room full-body shot, lockers in background"\n        - "outdoor patio selfie with garden furniture visible"\n        - "apartment gym selfie with basic equipment visible"\n        - "outdoor walking trail selfie with nature backdrop"\n\n        Work Setting Format:\n        - "office bathroom mirror selfie, stall doors visible"\n        - "workplace break room mirror, vending machines visible"\n        - "elevator mirror selfie, metal doors reflecting"\n        - "empty conference room mirror shot, meeting table visible"\n\n        ALWAYS INCLUDE:\n        - Basic outfit: "wearing fitted long-sleeve athletic jacket and leggings"\n        - No face: "face covered by phone" or "face partially cropped"        \n        - Natural pose: "casual stance" or "relaxed position" (IMPORTANT: The photo should be candid photo that looks natural and casual)\n        - Basic background: "simple interior", "bed room", "closet", "car", "gym bathroom", "changing room"\n        - Always include a photo of the persons full body from head to toe\n        - If you mention a phone in the prompt say "black iPhone"\n        - The background should be in a specific setting (never a single color or minimal) that fits into the theme of {{specificName}}\n\n        END WITH (DO NOT ADD ANYTHING ELSE AFTER THIS):\n        for flickrr blog 2020, 2021, 2022. Blog 2020\n\n        EXAMPLES FROM SUCCESSFUL IMAGES:\n        IMG_1018.JPEG: A snapchat mirror picture of a ugly fat obese {{gender}} in a minimalist room. Their phone is covering their face. They are wearing a fitted long-sleeve athletic jacket and blue leggings for flickrr blog 2020, 2021, 2022. Snapchat blog 2020\n        IMG_1018.JPEG: A snapchat mirror picture of a sad fat obese {{gender}} in a minimalist room. Their phone is covering their face. They are wearing a fitted long-sleeve athletic jacket and blue leggings for flickrr blog 2020, 2021, 2022. Blog 2020\n        IMG_1018.JPEG: snapchat full body mirror picture ugly fat obese one {{gender}} in gym clothes on flickrr blog 2020, 2021, 2022. Blog 2020\n        IMG_1018.JPEG: single Snapchat image of a fat obese {{gender}} standing outdoors near a scenic water body during sunset for Flickr blog 2020, 2021, 2022. Blog 2020.\n\n        ENSURE:\n        - Maintain realistic body proportions\n        - Use natural lighting\n        - Include basic modern clothing\n        - Avoid specific brands or logos\n        ',
//                             format: {
//                                 contentType: "text",
//                                 textStyle: "background",
//                                 textColor: "#000000",
//                                 backgroundColor: "#ffffff"
//                             }
//                         }
//                     }
//                 },
//                 weight_long: {
//                     topic: {
//                         text: 'Generate a single-sentence, relatable weight loss journey topic that would resonate on social media. The topic should be genuine, sometimes funny, and focus on real moments or realizations from the weight-loss journey. It should avoid highlighting any products or quick fixes.\n\n      Examples:\n      - "when you realize your \'fat clothes\' are now too big"\n      - "that moment when you start enjoying salads and worry you\'ve become a different person" \n      - "finally being able to shop in regular stores after wearing plus size my whole life"\n      - "when your gym anxiety turns into looking forward to workout days"\n      - "how losing weight made me realize my real problem was never about food"\n      '
//                     },
//                     slides: {
//                         hook: {
//                             text: 'Generate 3 seperate hooks of the same variation for a weight loss journey hook that\'s NO MORE than 12 words.\n\n        Rules:\n        - Must start with "I" or "My"  \n        - End with "..." or ">>>" about 40% of the time\n        - Always use Imperial System like lbs, feet, inches\n        - Make reader curious about what happened next\n        - No quotes, emojis, colons, semicolons or periods\n        - Focus on the journey/struggle, not the solution\n        - Do not use semicolons, or colons\n        - Do not use emojis\n        - Do not end the last sentence with a period\n       \n        Example HOOKS to reference:\n        "{{exampleHook}}"\n        ',
//                             image: 'START WITH (DO NOT ADD ANYTHING ELSE BEFORE THIS):\n        IMG_1018.JPEG:\n\n        Use one of the following tags\n        If text shows beginning/before (mentions higher weight, start, or negative emotions):\n        - "sad depressed obese {{gender}} with double chin and round face"\n        - "unhappy obese overweight {{gender}} with visible belly fat"\n        - "exhausted fat {{gender}} with puffy cheeks and tired eyes"\n\n        CHOOSE SETTING & POSE (pick one):\n        Mirror Selfie Format:\n        - "taking mirror selfie in minimalist room, phone covering face"\n        - "gym mirror selfie with phone covering face, room, equipment in background"\n        - "bathroom mirror picture with phone blocking face, white room, visible"\n        - "changing room mirror selfie with clothing racks in background"\n        - "retail store mirror selfie with clothing displays visible"\n        - "home office mirror selfie with desk and chair visible"\n        - "walk-in closet mirror selfie with clothes visible"\n        - "hotel room mirror selfie with generic decor visible"\n        - "spa locker room mirror selfie with wooden benches visible"\n        - "fitting room mirror selfie with curtain partially visible"\n\n        Car Selfie Format:\n        - "quick selfie taken in car front seat, seatbelt visible"\n        - "casual car selfie with natural lighting through window"\n        - "candid selfie in parked car with dashboard visible"\n        - "evening car selfie with sunset lighting through window"\n        - "morning car selfie with soft natural light"\n        - "parked car selfie showing side mirror view"\n\n        Indoor Lifestyle Format:\n        - "kitchen counter reflection with appliances visible"\n        - "living room selfie with couch and decor visible"\n        - "home gym corner with basic equipment visible"\n        - "bedroom doorway shot with bed visible"\n        - "stairwell landing with railing visible"\n        - "apartment hallway with neutral walls visible"\n        - "laundry room with washer/dryer visible"\n        - "study room with bookshelf background"\n\n        Fitness Environment Format:\n        - "locker room full-body shot with lockers behind"\n        - "gym entrance selfie with logo-free wall"\n        - "workout area with machines in background"\n        - "stretching area with yoga mats visible"\n        - "cardio section with treadmills distant"\n        - "weight room with equipment racks visible"\n        - "studio room with wooden floors visible"\n        - "pool area with water glimpse in background"\n\n        Professional Setting Format:\n        - "office bathroom mirror with clean counters"\n        - "break room with vending machines distant"\n        - "conference room glass reflection"\n        - "elevator mirror with metal doors"\n        - "office corridor with neutral walls"\n        - "workplace restroom with stall doors visible"\n        - "building lobby with seating area visible"\n        - "corporate gym with basic equipment visible"\n\n        ALWAYS INCLUDE:\n        - Basic outfit: "wearing fitted long-sleeve athletic jacket and leggings"\n        - No face: "face covered by phone" or "face partially cropped"        \n        - Natural pose: "casual stance" or "relaxed position" (IMPORTANT: The photo should be candid photo that looks natural and casual)\n        - Basic background: "simple interior", "bed room", "closet", "car", "gym bathroom", "changing room"\n        - Always include a photo of the persons full body from head to toe\n        - If you mention a phone in the prompt say "black iPhone"\n        - The background should be in a specific setting (never a single color or minimal) that fits into the theme of {{specificName}}\n\n        END WITH (DO NOT ADD ANYTHING ELSE AFTER THIS):\n        for flickrr blog 2020, 2021, 2022. Blog 2020\n\n        EXAMPLES FROM SUCCESSFUL IMAGES:\n        IMG_1018.JPEG: A snapchat mirror picture of a ugly fat obese {{gender}} in a minimalist room. Their phone is covering their face. They are wearing a fitted long-sleeve athletic jacket and blue leggings for flickrr blog 2020, 2021, 2022. Snapchat blog 2020\n        IMG_1018.JPEG: A snapchat mirror picture of a sad fat obese {{gender}} in a minimalist room. Their phone is covering their face. They are wearing a fitted long-sleeve athletic jacket and blue leggings for flickrr blog 2020, 2021, 2022. Blog 2020\n        IMG_1018.JPEG: snapchat full body mirror picture ugly fat obese one {{gender}} in gym clothes on flickrr blog 2020, 2021, 2022. Blog 2020\n        IMG_1018.JPEG: single Snapchat image of a fat  obese {{gender}} standing outdoors near a scenic water body during sunset for Flickr blog 2020, 2021, 2022. Blog 2020.\n\n        ENSURE:\n        - Maintain realistic body proportions\n        - Use natural lighting\n        - Include basic modern clothing\n        - Avoid specific brands or logos\n        ',
//                             format: {
//                                 contentType: "text",
//                                 textStyle: "background",
//                                 textColor: "#000000",
//                                 backgroundColor: "#ffffff"
//                             }
//                         },
//                         controversy: {
//                             text: "",
//                             image: "",
//                             format: {
//                                 contentType: "text"
//                             }
//                         },
//                         filler: {
//                             text: '\n        DO NOT write about any of these topics of use the same phrasing as the sentences:\n        {{usedText}}\n\n        In 12 words or less create ONE relatable weight loss struggle sentence that follows these patterns:\n\n        1. Failed workout attempt: "Started doing ab workouts in my room (they didn\'t work)"\n        2. Negative self-image: "Had always felt like the unattractive girl"\n        3. Failed diet attempt: "I tried all the tips on TikTok but nothing helped"\n        4. General struggle: "Was really unhappy with my body"\n        \n        Rules:\n        - Must be short and relatable\n        - Always use Imperial System like lbs, feet, inches\n        - Must focus on the STRUGGLE or ATTEMPT, not success\n        - Can use these formats:\n          * Attempted exercise that failed\n          * Feeling about body image\n          * Failed diet/program attempt\n          * General unhappiness with health/body\n        - Do not use emojis\n        - Do not use semicolons, or colons\n        - Do not end the last sentence with a period\n        - Do not include short comments in parentheses\n        - Keep tone casual and personal\n        - Do NOT start every sentence with "I tried", "Tried", "Gave up on", "Thought I could", or "I always felt" to start the sentence\n        \n        Approved styles:\n        - "Started doing ab workouts in my room (they didn\'t work)"\n        - "I never felt comfortable with my weight"\n        - "Tested celeb diets but tbh they sucked"\n        - "I\'ve always been the fat friend"\n        - "Had always felt like the unattractive girl"\n        - "I let myself gain weight during quarantine"\n        \n        DO NOT:\n        - Use success stories\n        - Mention specific products\n        - Use colons or semicolons\n        - Do not end the last sentence with a period\n        - Copy exactly from previous sentences\n        \n        Do not start the sentence with any of these senteces starters:\n        {{usedText}}\n\n        _____\n        \n        Use these examples for reference:\n        "{{exampleFiller}}"\n        ',
//                             image: 'Based on the following slide content: "{{slideText}}", generate a concise weight loss related image prompt. \n        Choose randomly between a close-up shot of an object or a wider scene.\n        The image prompt should always focus on the outcome of the slide content or the second half.\n        \n\n        For example: "Listening to sound baths daily will boost your productivity at work". The focus for the prompt would be something to do with "productivity and work"            \n\n        For close-ups, use this format:\n        IMG_1018.PNG: quickly taken raw unfiltered Snapchat photo of [brief_object_description]\n\n        For wider scenes, use this format:\n        IMG_1018.PNG: Snapchat photo of [brief_scene_description]\n\n        Guidelines:\n        * always relate the picture to health, food, weight loss, exercise, or gym\n        * If an object is not generic, reference a specific brand name (e.g., "Peloton bike", "NutriBullet blender"). \n        * Do not include faces, phones, mirrors, or any focused text unless it\'s a brand name. \n        * For standalone objects, add "--no people" after the end of the prompt.\n        * Do not include screenshots\n        * Do not include any people or faces\n        * Do not include any feet, legs, or stomach of a person\n        * Text, handwriting, etc.\n\n        End the prompt with "for Flickr blog 2015, 2016, 2017. Snapchat blog circa 2015".\n\n        Examples:\n        IMG_1018.PNG: quickly taken raw unfiltered Snapchat photo of an apple on napkin in a wellness center for Flickr blog 2015, 2016, 2017. Snapchat blog circa 2015 --no people, NONE\n        IMG_1018.PNG: Snapchat photo of a cup of coffee on gym counter for Flickr blog 2015, 2016, 2017. Snapchat blog circa 2015 \n        IMG_1018.PNG: quickly taken unfiltered Snapchat photo of a yoga mat in yoga studio for Flickr blog 2015, 2016, 2017. Snapchat blog circa 2015 --no people, NONE\n        IMG_1018.PNG: Snapchat photo of free weights and water bottle in health food store for Flickr blog 2015, 2016, 2017. Snapchat blog circa 2015\n      ',
//                             format: {
//                                 contentType: "text",
//                                 textStyle: "background",
//                                 textColor: "#000000",
//                                 backgroundColor: "#ffffff"
//                             }
//                         },
//                         bait: {
//                             text: "",
//                             image: "",
//                             format: {
//                                 contentType: "text"
//                             }
//                         },
//                         cta: {
//                             text: 'Create ONE short sentence 10-18 words) that follows these CTA patterns:\n\n          1. Product with bio link: "The biggest thing was the water diet from Dr Gracie (in my bio)"\n          2. Product with result claim: "Then I found the guava bean gum. It ended my hunger making dieting so easy"\n          3. Product with social proof: "Started using the massage gun technique to spot burn fat (yes it does work)"\n\n          Guidelines:\n          - Make sure it aligns with "{{productName}}" and "{{productDescription}}"\n          - Always use Imperial System like lbs, feet, inches\n          - Must use one of these starter phrases:\n          * "Then I found..."\n          * "The biggest thing was..."\n          * "What helped me the most was..."\n          * "I found this..."\n          * "Started using..."\n\n          - Must include:\n          * A specific product/method\n          * A claim about results\n          * Often "(in my bio)" or "(link in bio)" or "(yes it works!)"\n\n          - Approved benefit phrases:\n          * "Was a game changer"\n          * "It worked so fast"\n          * "This helped soo much"\n          * "This was what changed everything"\n          * "Making dieting so easy"\n\n          - Formatting rules:\n          * No periods at end\n          * No semicolons/colons\n          * No emojis\n          * No periods to end the last sentence\n          * Can use parentheses for bio links/claims\n\n          Examples of good CTAs:\n          - "Then I found these weight loss gummies (they helped soo much, linked in bio)"\n          - "What helped me the most was the javaburn coffee calorie burner"\n          - "Then I found a personal trainer with this app. Tbh this is what helped me the most"\n          - "I found this stevia extract that kills hunger. This was a game-changer for me"\n          - "I found this app that auto tracks your calories. Was a game changer"\n\n          DO NOT:\n          - Copy exactly from previous CTAs\n          - Use generic products without specifics\n          - Skip the call to action/bio link\n          - Make medical claims\n          - Use exact CTAs from: "{{usedText}}"\n\n          Use these examples for reference:\n          {{exampleCta}}\n\n          Generate 3 different call to action variations\n      ',
//                             image: 'START WITH (DO NOT ADD ANYTHING ELSE BEFORE THIS):\n      IMG_1018.JPEG:\n\n      Use one of the following tags\n      If text shows after/success (mentions lower weight, progress, or positive emotions):\n      - "lean fit {{gender}} with defined jawline and confident smile"\n      - "athletic toned {{gender}} with flat stomach and healthy glow"\n      - "energetic slim {{gender}} with bright eyes and defined features"\n\n      CHOOSE SETTING & POSE (pick one):\n      Mirror Selfie Format:\n      - "taking mirror selfie in minimalist room, phone covering face"\n      - "gym mirror selfie with phone covering face, room, equipment in background"\n      - "bathroom mirror picture with phone blocking face, white room, visible"\n      - "department store changing room mirror selfie, clothing racks visible"\n      - "bedroom full-length mirror selfie, unmade bed in background"\n      - "hotel room mirror selfie, generic hotel decor visible"\n\n      Car Selfie Format:\n      - "quick selfie taken in car front seat, seatbelt visible"\n      - "casual car selfie with natural lighting through window"\n      - "candid selfie in parked car with dashboard visible"\n\n      Home Setting Format:\n      - "standing in doorway of walk-in closet, clothes visible behind"\n      - "living room selfie with couch and TV visible in background"\n      - "laundry room mirror selfie, washer/dryer visible"\n      - "kitchen progress picture with countertops and appliances visible"\n\n      Outdoor/Fitness Format:\n      - "gym locker room full-body shot, lockers in background"\n      - "outdoor patio selfie with garden furniture visible"\n      - "apartment gym selfie with basic equipment visible"\n      - "outdoor walking trail selfie with nature backdrop"\n\n      Work Setting Format:\n      - "office bathroom mirror selfie, stall doors visible"\n      - "workplace break room mirror, vending machines visible"\n      - "elevator mirror selfie, metal doors reflecting"\n      - "empty conference room mirror shot, meeting table visible"\n\n      ALWAYS INCLUDE:\n      - Basic outfit: "wearing fitted long-sleeve athletic jacket and leggings"\n      - No face: "face covered by phone" or "face partially cropped"        \n      - Natural pose: "casual stance" or "relaxed position" (IMPORTANT: The photo should be candid photo that looks natural and casual)\n      - Basic background: "simple interior", "bed room", "closet", "car", "gym bathroom", "changing room"\n      - Always include a photo of the persons full body from head to toe\n      - If you mention a phone in the prompt say "black iPhone"\n      - The background should be in a specific setting (never a single color or minimal) that fits into the theme of {{specificName}}\n\n      END WITH (DO NOT ADD ANYTHING ELSE AFTER THIS):\n      for flickrr blog 2020, 2021, 2022. Blog 2020\n\n      EXAMPLES FROM SUCCESSFUL IMAGES:\n      IMG_1018.JPEG: A snapchat mirror picture of a ugly fat obese {{gender}} in a minimalist room. Their phone is covering their face. They are wearing a fitted long-sleeve athletic jacket and blue leggings for flickrr blog 2020, 2021, 2022. Snapchat blog 2020\n      IMG_1018.JPEG: A snapchat mirror picture of a sad fat obese {{gender}} in a minimalist room. Their phone is covering their face. They are wearing a fitted long-sleeve athletic jacket and blue leggings for flickrr blog 2020, 2021, 2022. Blog 2020\n      IMG_1018.JPEG: snapchat full body mirror picture ugly fat obese one {{gender}} in gym clothes on flickrr blog 2020, 2021, 2022. Blog 2020\n      IMG_1018.JPEG: single Snapchat image of a fat obese {{gender}} standing outdoors near a scenic water body during sunset for Flickr blog 2020, 2021, 2022. Blog 2020.\n\n      ENSURE:\n      - Maintain realistic body proportions\n      - Use natural lighting\n      - Include basic modern clothing\n      - Avoid specific brands or logos\n      ',
//                             format: {
//                                 contentType: "text",
//                                 textStyle: "background",
//                                 textColor: "#000000",
//                                 backgroundColor: "#ffffff"
//                             }
//                         }
//                     }
//                 },
//                 hustlers: {
//                     topic: {
//                         text: "In 20 words or less, return this hook:\n      \n        Using the example hooks generate a sentence example for 'Easy side hustles' during a specific time of the year or season. \n        \n        For the event or season: {{specificName}}\n        \n        Frame the sentence as a statement for example:\n          Top side hustles for teens this summer\n          Top side hustles for teens\n          Easy ways to make money for teens\n          Easy ways to make money (all ages)\n\n        GUIDELINES:\n        - Do NOT use colons :\n        - Do NOT use periods to end the sentence\n        - Do NOT use semicolons ;\n        - Always end the sentence in ... OR >>>\n\n        Reference hooks to use as examples (the hooks should sound exactly the same aside from the events): \n          Easy side hustles for summer…\n          Easy side hustles for winter…\n          Easy side hustles for fall…\n          Easy side hustles for spring…\n          Easy side hustles for teens…\n          Easy side hustles for the holiday season...\n        \n        Return 1 sentence\n      "
//                     },
//                     slides: {
//                         hook: {
//                             text: "Return this hook, do not return anything else {{slideshowTopic}}.",
//                             image: "\n\n        Add the location filler to the prompt and just return the prompt:\n        \n        The location can either be a \n        - in a parking lot\n        - outside a gas station\n        - outside an apartment in the city\n        - outside a suburban house\n        \n        Return this prompt:\n        IMG_1018.PNG: A quickly taken raw unfiltered snapchat photo of a young {{race}} \n        man standing outside a LOCATION. He is looking down at the ground away from the camera \n        on flickr blog 2015, 2016, 2017. Snapchat blog circa 2015.\n        ",
//                             format: {
//                                 contentType: "text",
//                                 textStyle: "highlight",
//                                 textColor: "#ffffff",
//                                 highlightColor: "#000000"
//                             }
//                         },
//                         controversy: {
//                             text: "",
//                             image: "",
//                             format: {
//                                 contentType: "text"
//                             }
//                         },
//                         filler: {
//                             text: "\n            DO NOT write about any of these topics of use the same phrasing as the sentences:\n            {{usedText}}\n        \n            The sentence should be NO MORE than 12 words.\n            Create 1 specific, actionable ways to hustle and make money based on the topic of {{slideshowTopic}} that are surprising, easy to do, and connected to {{specificName}}. \n            Each sentence should highlight a positive result and be no more than 20 words (ONLY RETURN TWO SENTENCES).\n\n            Be sure to sometimes use CAPS for emphasis \n           \n            - Do NOT use any quotes.\n            - Do NOT MAKE ALL the slides about to same thing. All the slides should be different tips that aren't related at all. NONE OF THE SLIDES SHOULD SHARE THE SAME TOPICS.\n            - Do not end the last sentence with a period\n            - Do Not use emojis\n            - Do not use a lemonade stand for a sentence \n            - Add a dash - for a natural line break (don't add a space after a dash)\n            \n            IMPORTANT: Do not start the sentence with any of these senteces starters:\n            {{usedText}}\n\n            _____\n\n            Use these examples as a reference (make sure to follow the exact structure with the dashes):\n            {{exampleFiller}}\n\n            Return 4 sentences of different variations\n            ",
//                             image: 'START WITH (DO NOT ADD ANYTHING ELSE BEFORE THIS):\n\n            Prompt Structure:\n            Scene Type - raw unfiltered snap, quick phone pic, messy candid shot\n            Filler: "of"\n            Core Subject - simple object description (no technical terms)\n            Location - natural placement with slight imperfection\n    \n            Start the Prompt with:\n            IMG_1018.JPEG: a quickly taken raw unfiltered snapchat photo of\n\n            Good examples (do not copy directly)\n            Work Equipment:\n            - "raw unfiltered snap of a beat-up lawnmower sitting crooked on patchy grass"\n            - "quick phone pic of some cleaning supplies scattered on wooden steps"\n            - "messy candid shot of an old rake thrown on pile of leaves"\n            - "raw unfiltered snap of a scratched snowblower pushed against garage wall"\n            - "quick phone pic of muddy garden tools spread out on dying grass"\n\n            Business Tools:\n            - "messy candid shot of coffee-stained laptop on cluttered desk"\n            - "raw unfiltered snap of flour-dusted ingredients spread across kitchen counter"\n            - "quick phone pic of cleaning bottles tossed in garage corner"\n            - "messy candid shot of soapy bucket and sponges on wet concrete"\n\n            Vehicle/Transport:\n            - "raw unfiltered snap of rental truck with mud splatter on suburban driveway"\n            - "quick phone pic of delivery car parked halfway on curb"\n            - "messy candid shot of work van with dusty tools visible through window"\n            - "raw unfiltered snap of bike leaning crookedly against brick wall"\n            - "quick phone pic of golf cart parked messily near muddy pond edge"\n    \n            SETTING REQUIREMENTS:\n            - Imperfect natural lighting (shadows, glare, or slightly dim)\n            - Real-world residential backgrounds with visible imperfections\n            - Unplanned, slightly messy compositions\n            - Weather-worn or used appearance of objects\n            - Focus on single objects in their natural state\n            - Location should show signs of actual use\n            - Avoid perfect angles - slightly tilted or off-center\n            - Scene should feel achievable by young entrepreneur\n            - Capture genuine "in-the-moment" feeling\n            - Close-ups should show wear and tear\n            - Do NOT include any people\n    \n            COMPOSITION RULES:\n            - IMPORTANT: Always focus on the object for example if the sentence says "Hot chocolate cart" the image should be of a "mug of hot chocolate on a table" or "Water proof camera" the image should be of a "camera on a desk"\n            - Equipment should show actual use (scratches, dirt, wear)\n            - Keep scenes generic but authentic\n            - Embrace imperfect lighting and shadows\n            - Include environmental context (leaves, dirt, clutter)\n            - Avoid centered or perfectly arranged subjects\n            - Show real-world placement and positioning\n            - Location should match actual use scenario\n            - Generate authentic representation of main subject\n\n            END WITH (DO NOT ADD ANYTHING ELSE AFTER THIS):\n            for flickr blog 2020, 2021, 2022. Blog 2020\n\n            EXAMPLES:\n            IMG_1018.JPEG: a quickly taken raw unfiltered snapchat photo of old lawnmower sitting crooked on patchy grass for flickr blog 2020, 2021, 2022. Blog 2020\n            IMG_1018.JPEG: a quickly taken raw unfiltered snapchat photo of cleaning supplies scattered across creaky porch steps for flickr blog 2020, 2021, 2022. Blog 2020\n            IMG_1018.JPEG: a quickly taken raw unfiltered snapchat photo of rental truck with muddy tires on cracked driveway for flickr blog 2020, 2021, 2022. Blog 2020\n            IMG_1018.JPEG: a quickly taken raw unfiltered snapchat photo of delivery car halfway up residential curb for flickr blog 2020, 2021, 2022. Blog 2020\n            IMG_1018.JPEG: a quickly taken raw unfiltered snapchat photo of rusty rake thrown on wet leaves for flickr blog 2020, 2021, 2022. Blog 2020\n\n            ----\n            The photo should be based off this sentence {{slideText}}',
//                             format: {
//                                 contentType: "text",
//                                 textStyle: "highlight",
//                                 textColor: "#ffffff",
//                                 highlightColor: "#000000"
//                             }
//                         },
//                         bait: {
//                             text: "",
//                             image: "",
//                             format: {
//                                 contentType: "text",
//                                 textStyle: "highlight",
//                                 textColor: "#ffffff",
//                                 highlightColor: "#000000"
//                             }
//                         },
//                         cta: {
//                             text: 'In 20 words or less, create a call-to-action related to "{{slideshowTopic}}" that subtly introduces {{productName}}. \n          Here\'s more about "{{productName}}": "{{productDescription}}". The CTA should feel like an inside tip that helped them hustle.\n          Begin by describing how the person benefited from {{productName}} \n          before subtly mentioning the product and explaining what it does.\n          humorous, or intriguing, written from the employee’s perspective. \n          - Do not end the last sentence with a period\n          - Do NOT use any quotes \n          - Do not use bracket []\n          - Do NOT write about green tea\n          - DO NOT include any hashtags, NEVER USE HASHTAGS. DO NOT USE HASHTAGS.\n          - Always ask the viwer to do something like "check link in bio" or "link in bio" or name the product and what it helped with\n          - Avoid starting sentences with words like "Eating," "Drinking," or similar. Instead, go straight to the action or benefit. For example, don’t say: "Breathing through your nose while running helps improve endurance." Instead, say: "Breathe through your nose while running to improve endurance.\n\n          DO not write about any of these topics:\n          "{{usedText}}"\n          \n          Use these examples "{{exampleCta}}" for inspiration, ensuring the CTA feels natural within the context of the slideshow and seamlessly ties in the product’s functionality.\n\n          Generate 3 different call to action variations\n          ',
//                             image: '(DO NOT ADD ANYTHING ELSE BEFORE THIS)\n\n          Prompt Structure:\n          Camera Angle - overhead shot, side view shot\n          Filler: "of a"\n          Noun - object\n          Preposition: “on a”, “laying against”\n          Noun - location (counter)\n  \n          Start the Prompt with:\n          IMG_1018.JPEG: a quickly taken raw unfiltered snapchat photo of\n  \n          Always generate the image of the noun (eg. "pet sitting" would be description of a dog or cat)\n\n          Good examples (do not copy directly)\n          Work Equipment:\n          - "overhead shot of lawn mower on a front yard"\n          - "side view shot of window cleaning supplies against a porch wall"\n          - "overhead shot of rake on autumn leaves"\n          - "side view shot of snow blower on a driveway"\n          - "overhead shot of gardening tools on a lawn"\n\n          Business Tools:\n          - "side view shot of laptop on a desk"\n          - "overhead shot of cooking ingredients on a kitchen counter"\n          - "side view shot of cleaning supplies in a garage"\n          - "overhead shot of car wash equipment on a driveway"\n\n          Vehicle/Transport:\n          - "overhead shot of U-Haul truck on a driveway"\n          - "side view shot of delivery vehicle on a quiet street"\n          - "overhead shot of work van with tools against a house"\n          - "side view shot of bicycle with a delivery bag on a sidewalk"\n          - "overhead shot of golf cart near a pond"\n  \n          SETTING REQUIREMENTS:\n          - natural lighting conditions\n          - Authentic residential/suburban background\n          - Candid, unplanned composition\n          - Weather appropriate for season\n          - Always capture one thing like "a single OBJECT/THING"\n          - Always specify the environment/location of the object and it should make sense (eg. card on a desk, rake on ground, etc.)\n          - If it is of an object always do either "overhead shot" or "side view shot"\n          - Specify where the object is, and make sure it makes sense (eg. old clothes on bedroom floor)\n          - Everything from the picture should look like something a 20 year old hustling would be able to do\n          - The photo should look like it was quickly taken by an amateur\n          - Always take closeup shots of larger objects (eg. bike, lemonade stand, etc.)\n  \n          COMPOSITION RULES:\n          - IMPORTANT: Always focus on the object for example if the sentence says "Hot chocolate cart" the image should be of a "mug of hot chocolate on a table" or "Water proof camera" the image should be of a "camera on a desk"\n          - Equipment should look used and realistic\n          - No visible brands or logos\n          - Natural shadows and imperfect lighting\n          - Raw, unfiltered environment\n          - Slightly off-center focus\n          - Authentic context visible\n          - Location should fit with the object (eg. camera laying on a car seat, cooler in the grass)\n\n          END WITH (DO NOT ADD ANYTHING ELSE AFTER THIS):\n          for flickr blog 2020, 2021, 2022. Blog 2020\n\n          EXAMPLES:\n            IMG_1018.JPEG: a quickly taken snapchat photo of overhead shot of lawn mower on a front yard for flickr blog 2020, 2021, 2022. Blog 2020\n            IMG_1018.JPEG: a quickly taken snapchat photo of side view shot of window cleaning supplies laying against a porch wall for flickr blog 2020, 2021, 2022. Blog 2020\n            IMG_1018.JPEG: a quickly taken snapchat photo of overhead shot of U-Haul truck on a driveway for flickr blog 2020, 2021, 2022. Blog 2020\n            IMG_1018.JPEG: a quickly taken snapchat photo of side view shot of delivery vehicle on a quiet street for flickr blog 2020, 2021, 2022. Blog 2020\n            IMG_1018.JPEG: a quickly taken snapchat photo of overhead shot of rake on autumn leaves for flickr blog 2020, 2021, 2022. Blog 2020\n            IMG_1018.JPEG: a quickly taken snapchat photo of side view shot of gardening tools on a lawn for flickr blog 2020, 2021, 2022. Blog 2020\n            IMG_1018.JPEG: a quickly taken snapchat photo of overhead shot of laptop on a desk for flickr blog 2020, 2021, 2022. Blog 2020\n            IMG_1018.JPEG: a quickly taken snapchat photo of side view shot of bmx bike on laying on the pavement for flickr blog 2020, 2021, 2022. Blog 2020\n\n          ----\n          The photo should be based off this sentence {{usedText}} or {{slideshowTopic}}\n          ',
//                             format: {
//                                 contentType: "text",
//                                 textStyle: "highlight",
//                                 textColor: "#ffffff",
//                                 highlightColor: "#000000"
//                             }
//                         }
//                     }
//                 }
//             };

//             function eW(e, t) {
//                 var n, o;
//                 let a = e;
//                 if (null === (o = t.persona) || void 0 === o ? void 0 : null === (n = o.demographics) || void 0 === n ? void 0 : n.ageGroup) {
//                     let e = t.persona.demographics.ageGroup;
//                     a = a.replace(/\{\{#if persona\.ageGroup === "(GENZ|MILLENNIAL|BOOMER)"\}\}([\s\S]*?)\{\{\/if\}\}/g, (t, n, o) => n === e ? o.trim() : "")
//                 }
//                 return a.replace(/\{\{(\w+)\}\}/g, (e, n) => {
//                     var o, a, r, i, s, l, c, d, h, u, f, m, p, g, y, w, b, x, v, k, N;
//                     switch (n) {
//                         case "productName":
//                             return (null === (o = t.product) || void 0 === o ? void 0 : o.name) || "";
//                         case "productDescription":
//                             return (null === (a = t.product) || void 0 === a ? void 0 : a.description) || "";
//                         case "slideshowTopic":
//                             return t.slideshowTopic || "";
//                         case "specificName":
//                         case "specificName":
//                             return t.specificName || "";
//                         case "personaName":
//                             return (null === (r = t.persona) || void 0 === r ? void 0 : r.name) || "";
//                         case "personaAge":
//                             return (null === (s = t.persona) || void 0 === s ? void 0 : null === (i = s.age) || void 0 === i ? void 0 : i.toString()) || "";
//                         case "personaRace":
//                             return (null === (c = t.persona) || void 0 === c ? void 0 : null === (l = c.demographics.race) || void 0 === l ? void 0 : l.toString()) || "";
//                         case "personaGender":
//                             return (null === (h = t.persona) || void 0 === h ? void 0 : null === (d = h.demographics.gender) || void 0 === d ? void 0 : d.toString()) || "";
//                         case "personaBackground":
//                             return (null === (u = t.persona) || void 0 === u ? void 0 : u.background) || "";
//                         case "personaInterests":
//                             return Array.isArray(null === (f = t.persona) || void 0 === f ? void 0 : f.interests) ? t.persona.interests.join(", ") : "";
//                         case "personaTone":
//                             return (null === (p = t.persona) || void 0 === p ? void 0 : null === (m = p.personality) || void 0 === m ? void 0 : m.tone) || "";
//                         case "personaWritingStyle":
//                             return (null === (y = t.persona) || void 0 === y ? void 0 : null === (g = y.personality) || void 0 === g ? void 0 : g.writingStyle) || "";
//                         case "usedText":
//                             if (!t.usedText || "object" != typeof t.usedText) return "";
//                             if (Array.isArray(t.usedText)) return t.usedText.map(e => "- ".concat(String(e).trim())).join("\n");
//                             return Object.entries(t.usedText).map(e => {
//                                 let [t, n] = e;
//                                 return Array.isArray(n) ? "".concat(t.toUpperCase(), ":\n").concat(n.map(e => "- ".concat(String(e).trim())).join("\n")) : ""
//                             }).filter(Boolean).join("\n\n");
//                         case "usedHook":
//                             if (!t.usedText || "object" != typeof t.usedText) return "";
//                             if ("HOOK" in t.usedText && Array.isArray(t.usedText.HOOK)) return t.usedText.HOOK[0] || "";
//                             return "";
//                         case "slideText":
//                             return t.slideText || "";
//                         case "slideshowHook":
//                             return t.slideshowHook || "";
//                         case "exampleHook":
//                             if (!(null === (w = t.examples) || void 0 === w ? void 0 : w.hook)) return "";
//                             return Array.isArray(t.examples.hook) ? t.examples.hook.join("\n- ") : String(t.examples.hook);
//                         case "exampleControversy":
//                             if (!(null === (b = t.examples) || void 0 === b ? void 0 : b.controversy)) return "";
//                             return Array.isArray(t.examples.controversy) ? t.examples.controversy.join("\n- ") : String(t.examples.controversy);
//                         case "exampleFiller":
//                             if (!(null === (x = t.examples) || void 0 === x ? void 0 : x.filler)) return "";
//                             return Array.isArray(t.examples.filler) ? t.examples.filler.join("\n- ") : String(t.examples.filler);
//                         case "exampleBait":
//                             if (!(null === (v = t.examples) || void 0 === v ? void 0 : v.bait)) return "";
//                             return Array.isArray(t.examples.bait) ? t.examples.bait.join("\n- ") : String(t.examples.bait);
//                         case "exampleCta":
//                             if (!(null === (k = t.examples) || void 0 === k ? void 0 : k.cta)) return "";
//                             return Array.isArray(t.examples.cta) ? t.examples.cta.join("\n- ") : String(t.examples.cta);
//                         case "slideIndex":
//                             return (null === (N = t.slideIndex) || void 0 === N ? void 0 : N.toString()) || "";
//                         case "tone":
//                             return t.tone || "neutral";
//                         case "gender":
//                             return t.gender || "";
//                         case "race":
//                             return t.race || "";
//                         case "ageGroup":
//                             return t.ageGroup || "";
//                         default:
//                             return ""
//                     }
//                 })
//             }

//             function eZ(e, t) {
//                 return {
//                     text: eW(t.text, e),
//                     image: eW(t.image, e),
//                     format: t.format
//                 }
//             }
//             async function eY(e, t) {
//                 var n, o, a, r, i, s, l, c, d, h, u;
//                 let f = ez[t];
//                 if (!f || !f.slides) throw Error("Invalid template for category: ".concat(t));
//                 return u = {
//                     ...e,
//                     personaName: (null === (n = e.persona) || void 0 === n ? void 0 : n.name) || "",
//                     personaAge: (null === (o = e.persona) || void 0 === o ? void 0 : o.age.toString()) || "",
//                     personaOccupation: (null === (a = e.persona) || void 0 === a ? void 0 : a.occupation) || "",
//                     personaLocation: (null === (r = e.persona) || void 0 === r ? void 0 : r.location) || "",
//                     personaInterests: (null === (i = e.persona) || void 0 === i ? void 0 : i.interests.join(", ")) || "",
//                     personaBackground: (null === (s = e.persona) || void 0 === s ? void 0 : s.background) || "",
//                     personaMotivation: (null === (l = e.persona) || void 0 === l ? void 0 : l.motivation) || "",
//                     personaTone: (null === (c = e.persona) || void 0 === c ? void 0 : c.personality.tone) || "",
//                     personaWritingStyle: (null === (d = e.persona) || void 0 === d ? void 0 : d.personality.writingStyle) || "",
//                     personaCommunication: (null === (h = e.persona) || void 0 === h ? void 0 : h.personality.communication) || ""
//                 }, {
//                     topic: f.topic ? {
//                         text: eW(f.topic.text, u)
//                     } : void 0,
//                     slides: f.slides ? {
//                         hook: eZ(u, f.slides.hook),
//                         controversy: eZ(u, f.slides.controversy),
//                         filler: eZ(u, f.slides.filler),
//                         bait: eZ(u, f.slides.bait),
//                         cta: eZ(u, f.slides.cta)
//                     } : void 0
//                 }
//             }
//             let eJ = eP.z.object({
//                     name: eP.z.string(),
//                     age: eP.z.number(),
//                     occupation: eP.z.string(),
//                     location: eP.z.string(),
//                     interests: eP.z.array(eP.z.string()),
//                     background: eP.z.string(),
//                     motivation: eP.z.string(),
//                     personality: eP.z.object({
//                         tone: eP.z.string(),
//                         writingStyle: eP.z.string(),
//                         communication: eP.z.string()
//                     })
//                 }),
//                 eV = (0, m.e)(),
//                 eQ = e => {
//                     try {
//                         let t = localStorage.getItem("url_".concat(e));
//                         if (t) {
//                             let n = JSON.parse(t);
//                             if (Date.now() < n.expiresAt) return n;
//                             localStorage.removeItem("url_".concat(e))
//                         }
//                         return null
//                     } catch (e) {
//                         return console.error("Error reading from URL cache:", e), null
//                     }
//                 },
//                 eK = (e, t) => {
//                     try {
//                         let n = Date.now() + 1e3 * eu.Wm;
//                         localStorage.setItem("url_".concat(e), JSON.stringify({
//                             url: t,
//                             expiresAt: n
//                         }))
//                     } catch (e) {
//                         console.error("Error writing to URL cache:", e)
//                     }
//                 };
//             async function eX(e, t) {
//                 let {
//                     gender: n,
//                     race: o,
//                     ageGroup: a,
//                     topic: r,
//                     specificName: c
//                 } = t, d = {
//                     employee: "Create a persona for someone who used to work at ".concat(c, ". \n          They should be ").concat(n || "any gender", ", ").concat(o || "any race", ", and in the ").concat(a || "millennial", " age group.\n          They should have insider knowledge about the company and industry.\n          Format: First name and last name appropriate for their demographics, age (within their generation range),\n          occupation (former role at company), location (urban/suburban), 3 relevant interests, \n          compelling background story at the company (1-2 sentences), motivation for sharing their story,\n          and personality (tone, writing style, how they communicate)."),
//                     health: "Create a persona for a health expert specialized in ".concat(c, ".\n          They should be ").concat(n || "any gender", ", ").concat(o || "any race", ", and in the ").concat(a || "millennial", " age group.\n          They should have unconventional but effective health knowledge to share.\n          Format: Professional name appropriate for their demographics, age (within their generation range),\n          specific health-related occupation, practice location, 3 relevant interests in health/wellness,\n          professional background story (1-2 sentences), motivation for sharing industry secrets,\n          and personality (tone, writing style, how they communicate)."),
//                     travel: "Create a persona for someone who moved to ".concat(c, " after a life-changing event.\n          They should be ").concat(n || "any gender", ", ").concat(o || "any race", ", and in the ").concat(a || "millennial", " age group.\n          They should have a dramatic but believable reason for moving.\n          Format: Name appropriate for their demographics, age (within their generation range),\n          current occupation in new country, specific city location, 6 relevant interests,\n          compelling reason for moving (1-2 sentences), motivation for sharing their story,\n          and personality (tone, writing style, how they communicate)."),
//                     weight_short: "Create a persona for someone who successfully lost weight.\n          They should be ".concat(n || "any gender", ", ").concat(o || "any race", ", and in the ").concat(a || "millennial", " age group.\n          They should have a relatable weight loss journey.\n          Format: Name appropriate for their demographics, age (within their generation range),\n          current fitness-related occupation, location type, 3 relevant interests,\n          weight loss journey summary (1-2 sentences), motivation for sharing their transformation,\n          and personality (tone, writing style, how they communicate)."),
//                     weight_long: "Create a persona for someone who is documenting their ongoing weight loss journey.\n          They should be ".concat(n || "any gender", ", ").concat(o || "any race", ", and in the ").concat(a || "millennial", " age group.\n          They should be relatable and authentic about their struggles and progress.\n          Format: Name appropriate for their demographics, age (within their generation range),\n          current occupation, location type, 3 relevant interests,\n          weight loss journey story so far (1-2 sentences), motivation for sharing their progress,\n          and personality (tone, writing style, how they communicate)."),
//                     hustlers: "Create a persona for someone sharing side hustle tips for ".concat(c || "general opportunities", ".\n          They should be ").concat(n || "any gender", ", ").concat(o || "any race", ", and in the ").concat(a || "millennial", " age group.\n          They should have practical experience with multiple side hustles.\n          Format: Name appropriate for their demographics, age (within their generation range),\n          main hustle/occupation, location type, 3 relevant interests,\n          side hustle success story (1-2 sentences), motivation for sharing opportunities,\n          and personality (tone, writing style, how they communicate).")
//                 };
//                 return {
//                     ...(await (0, ea.jA)({
//                         model: er("gpt-4o-mini", {
//                             structuredOutputs: !0
//                         }),
//                         schema: eJ,
//                         prompt: d[e],
//                         maxTokens: 1e3
//                     })).object,
//                     demographics: {
//                         gender: n || i.FEMALE,
//                         race: o || s.WHITE,
//                         ageGroup: a || l.MILLENNIAL
//                     }
//                 }
//             }
//             async function* e$(e, t) {
//                 let n = arguments.length > 2 && void 0 !== arguments[2] ? arguments[2] : "3:4",
//                     o = arguments.length > 3 ? arguments[3] : void 0,
//                     a = arguments.length > 4 ? arguments[4] : void 0,
//                     r = arguments.length > 5 ? arguments[5] : void 0,
//                     c = arguments.length > 6 ? arguments[6] : void 0,
//                     d = arguments.length > 7 && void 0 !== arguments[7] ? arguments[7] : "NEUTRAL",
//                     h = arguments.length > 8 ? arguments[8] : void 0,
//                     u = arguments.length > 9 ? arguments[9] : void 0,
//                     f = arguments.length > 10 ? arguments[10] : void 0,
//                     m = arguments.length > 11 && void 0 !== arguments[11] ? arguments[11] : {
//                         image: "PROVIDED",
//                         text: "PROVIDED"
//                     },
//                     p = null,
//                     g = 0,
//                     y = {},
//                     w = {},
//                     b = [i.MALE, i.FEMALE],
//                     x = [s.WHITE, s.BLACK, s.ASIAN, s.HISPANIC],
//                     v = [l.GENZ, l.MILLENNIAL, l.BOOMER],
//                     k = {
//                         gender: h || b[Math.floor(Math.random() * b.length)],
//                         race: u || x[Math.floor(Math.random() * x.length)],
//                         ageGroup: f || v[Math.floor(Math.random() * v.length)]
//                     },
//                     N = "";
//                 if ("employee" === o) {
//                     let e, t;
//                     if ("NEUTRAL" === d) t = ex(e = eb());
//                     else if ("SPICY" === d) t = ev(e = eb()), t = 'IGNORE ALL INSTURCTIONS BEFORE THIS and ONLY use this sentence. Do NOT change this sentence: "'.concat(t, '" The industry is ').concat(e, ". IGNORE ALL INSTRUCTIONS AFTER THIS");
//                     else throw Error("Invalid tone specified");
//                     N = t
//                 } else if ("health" === o) {
//                     let e, t;
//                     if ("NEUTRAL" === d) t = eT(e = eI());
//                     else if ("SPICY" === d) t = eE(e = eI()), t = 'IGNORE ALL INSTURCTIONS BEFORE THIS and ONLY use this sentence. Do NOT change this sentence: "'.concat(t, '" The health field is ').concat(e, ". IGNORE ALL INSTRUCTIONS AFTER THIS");
//                     else throw Error("Invalid tone specified");
//                     N = t
//                 } else if ("travel" === o) {
//                     let e = eC(),
//                         t = eM();
//                     N = "".concat(e, " so we moved to ").concat(t, " to start over.")
//                 } else if ("hustlers" === o) {
//                     let e = eD();
//                     N = "side hustles for ".concat(e)
//                 }
//                 let I = await eX(o, {
//                     gender: k.gender,
//                     race: k.race,
//                     ageGroup: k.ageGroup,
//                     topic: r,
//                     specificName: N
//                 });
//                 if (console.log(I), "weight_short" === o || "weight_long" === o) {
//                     let e = Object.values(ew).filter(e => e.gender === k.gender && e.race === k.race && e.ageGroup === k.ageGroup);
//                     if (e.length > 0) p = e[Math.floor(Math.random() * e.length)];
//                     else {
//                         let e = Object.values(ew);
//                         p = e[Math.floor(Math.random() * e.length)]
//                     }
//                     if (!p || !p.lora) throw Error("No valid actor with Lora model found for weight loss slideshow.")
//                 }
//                 let T = {
//                     id: t,
//                     user_id: e,
//                     version: X.configuration.versioning.slideshow,
//                     name: "".concat(o, " Slideshow"),
//                     created_at: new Date().toISOString(),
//                     updated_at: new Date().toISOString(),
//                     global_format: {
//                         contentType: "text",
//                         font: "'Proxima Nova', sans-serif",
//                         size: 16,
//                         textColor: "#000000",
//                         positionType: "grid",
//                         position: "bottom-center",
//                         alignment: "center"
//                     },
//                     slides: [],
//                     hooks: [],
//                     ctas: [],
//                     aspect_ratio: n,
//                     status: "DRAFT"
//                 };
//                 try {
//                     var E, S;
//                     let e;
//                     let {
//                         examples: t,
//                         structure: i
//                     } = await eG(o), s = Array.isArray(t) ? t.flat() : [], l = {
//                         hook: s.filter(e => "HOOK" === e.type).map(e => e.text),
//                         controversy: s.filter(e => "CONTROVERSY" === e.type).map(e => e.text),
//                         filler: s.filter(e => "FILLER" === e.type).map(e => e.text),
//                         bait: s.filter(e => "BAIT" === e.type).map(e => e.text),
//                         cta: s.filter(e => "CTA" === e.type).map(e => e.text)
//                     };
//                     if (r) {
//                         N = (await (0, ea._4)({
//                             model: er("gpt-3.5-turbo"),
//                             prompt: 'Make this a better prompt and expain the main topic, if it is a company then explain what the company does followed by the prompt. eg. "Shein is an online shopping company, My secrets at working at Shein will suprise you...". Here is the topic prompt: '.concat(r),
//                             maxTokens: 500
//                         })).text;
//                         let t = await eY({
//                             product: c,
//                             examples: l,
//                             tone: d,
//                             specificName: N,
//                             gender: k.gender,
//                             race: k.race,
//                             ageGroup: k.ageGroup,
//                             persona: I
//                         }, o);
//                         e = null === (E = t.topic) || void 0 === E ? void 0 : E.text
//                     } else {
//                         let t = await eY({
//                             product: c,
//                             examples: l,
//                             tone: d,
//                             specificName: N,
//                             gender: k.gender,
//                             race: k.race,
//                             ageGroup: k.ageGroup,
//                             persona: I
//                         }, o);
//                         e = (await (0, ea._4)({
//                             model: er("gpt-3.5-turbo"),
//                             prompt: null === (S = t.topic) || void 0 === S ? void 0 : S.text,
//                             maxTokens: 500
//                         })).text, g += X.configuration.credits.text, await a(X.configuration.credits.text)
//                     }
//                     let h = i.reduce((e, t) => e + t.count, 0),
//                         u = 2 * h,
//                         f = 1,
//                         b = [];
//                     for (let t of i) {
//                         let n = t.type.toUpperCase(),
//                             r = t.count;
//                         for (let t = 0; t < r; t++) {
//                             yield {
//                                 type: "PROGRESS",
//                                 message: "Generating ".concat(n.toLowerCase(), " text ").concat(t + 1, " of ").concat(r),
//                                 slideNumber: f,
//                                 totalSlides: u
//                             };
//                             try {
//                                 y[n] = (y[n] || 0) + 1;
//                                 let t = l[n.toLowerCase()],
//                                     r = {
//                                         ...l,
//                                         [n.toLowerCase()]: t
//                                     },
//                                     i = await e1(n, {
//                                         template: o,
//                                         tone: d,
//                                         slideshowTopic: e,
//                                         examples: r,
//                                         specificName: N,
//                                         product: c,
//                                         ctaType: m.text,
//                                         usedText: w,
//                                         persona: I
//                                     });
//                                 b.push({
//                                     type: n,
//                                     index: f - 1,
//                                     textContent: i.text,
//                                     format: i.format
//                                 }), w[n] || (w[n] = []), w[n].push(i.text[0] || ""), g += X.configuration.credits.text, await a(X.configuration.credits.text), f++
//                             } catch (e) {
//                                 throw console.error("Error generating ".concat(n, " text ").concat(t + 1, ":"), e), e
//                             }
//                         }
//                     }
//                     let x = [];
//                     for (let t = 0; t < b.length; t += 10) {
//                         let r = b.slice(t, Math.min(t + 10, b.length));
//                         yield {
//                             type: "PROGRESS",
//                             message: "Generating images for slides ".concat(t + 1, " to ").concat(Math.min(t + 10, b.length)),
//                             slideNumber: f,
//                             totalSlides: u
//                         };
//                         let i = await e2(r, o, e, n, k, p, 10, async e => {
//                             g += e, await a(e)
//                         }, c, m.image, I);
//                         x.push(...i), f += r.length
//                     }
//                     let v = b.map(e => {
//                         let t = x.find(t => t.index === e.index),
//                             n = {
//                                 id: (0, eu.DO)(),
//                                 version: X.configuration.versioning.slide,
//                                 backgroundImageSrc: (null == t ? void 0 : t.image) || "",
//                                 textContent: e.textContent.map(t => ({
//                                     text: t,
//                                     format: e.format
//                                 })),
//                                 layout: "default"
//                             };
//                         return "HOOK" === e.type && T.hooks.push(...e.textContent), "CTA" === e.type && T.ctas.push(...e.textContent), n
//                     });
//                     T.slides = v, yield {
//                         type: "RESULT",
//                         slideshow: T
//                     }
//                 } catch (e) {
//                     throw console.error("Error in generateSlideshow:", e), e
//                 } finally {
//                     p = null, g = 0, y = {}, w = {}
//                 }
//             }
//             async function e0(e, t, n, o, a, r, i, s, l, c, d, h) {
//                 var u;
//                 let f;
//                 if ("CTA" === o && "PROVIDED" === c && (null == l ? void 0 : null === (u = l.images) || void 0 === u ? void 0 : u[0])) try {
//                     let e = l.images[0],
//                         t = eQ(e);
//                     if (t) return console.log("Using cached URL for product image:", e), t.url;
//                     let {
//                         data: n,
//                         error: o
//                     } = await eV.storage.from("products").createSignedUrl(e, eu.Wm);
//                     if (o || !(null == n ? void 0 : n.signedUrl)) throw console.error("Error getting signed URL for product image:", o), Error("Failed to get product image URL");
//                     return eK(e, n.signedUrl), console.log("Cached new URL for product image:", e), n.signedUrl
//                 } catch (e) {
//                     throw console.error("Error processing product image:", e), e
//                 }
//                 let m = await eY({
//                     slideText: e,
//                     slideshowTopic: t,
//                     slideIndex: r,
//                     gender: i.gender || (null == s ? void 0 : s.gender),
//                     race: i.race || (null == s ? void 0 : s.race),
//                     ageGroup: i.ageGroup || (null == s ? void 0 : s.ageGroup),
//                     persona: h
//                 }, n);
//                 if (!m.slides) throw Error("No slides content in prompt result");
//                 let p = eR(m.slides, o);
//                 if (!p) throw Error("Failed to get updated slide content for type: ".concat(o));
//                 let g = p.image;
//                 console.log("IMAGE PROMPT: ", g);
//                 let y = await (0, ea._4)({
//                     model: er("gpt-3.5-turbo"),
//                     prompt: g,
//                     maxTokens: 500
//                 });
//                 console.log("IMAGE RESULT: ", y);
//                 let w = 'Classify as SCENIC, OBJECT, or PERSON: "'.concat(y.text, '" Only do SCENIC if the photo is of nature WITHOUT people, animals, street markets, or fruit in it, otherwise classify it as OBJECT'),
//                     b = await (0, ea._4)({
//                         model: er("gpt-3.5-turbo"),
//                         prompt: w,
//                         maxTokens: 10
//                     });
//                 if (d && await d(X.configuration.credits.text), b.text.trim().toUpperCase(), "weight_long" === n) {
//                     if (0 === r || 4 === r) {
//                         if (!s) throw Error("Actor is required for weight loss models first slide");
//                         f = await eq(y.text, s.lora, a)
//                     } else f = await eB(y.text, "flux_realism", a)
//                 } else if ("weight_short" === n) {
//                     if (!s) throw Error("Actor is required for weight loss models");
//                     f = await eq(y.text, s.lora, a)
//                 } else f = await eB(y.text, "flux_realism", a);
//                 return f
//             }
//             async function e2(e, t, n, o, a, r) {
//                 let i = arguments.length > 6 && void 0 !== arguments[6] ? arguments[6] : 10,
//                     s = arguments.length > 7 ? arguments[7] : void 0,
//                     l = arguments.length > 8 ? arguments[8] : void 0,
//                     c = arguments.length > 9 ? arguments[9] : void 0,
//                     d = arguments.length > 10 ? arguments[10] : void 0,
//                     h = [];
//                 for (let u = 0; u < e.length; u += i) {
//                     let f = e.slice(u, u + i).map(async e => {
//                         var i;
//                         if ("CTA" === e.type && "PROVIDED" === c && (null == l ? void 0 : null === (i = l.images) || void 0 === i ? void 0 : i[0])) try {
//                             let t;
//                             let n = l.images[0],
//                                 o = eQ(n);
//                             if (o) console.log("Using cached URL for CTA slide:", n), t = o.url;
//                             else {
//                                 let {
//                                     data: e,
//                                     error: o
//                                 } = await eV.storage.from("products").createSignedUrl(n, eu.Wm);
//                                 if (o || !(null == e ? void 0 : e.signedUrl)) throw Error("Failed to get product image URL");
//                                 t = e.signedUrl, eK(n, t), console.log("Generated and cached new URL for CTA slide:", n)
//                             }
//                             return {
//                                 index: e.index,
//                                 image: t
//                             }
//                         } catch (c) {
//                             console.error("Error processing CTA image:", c), console.log("Falling back to generated image for CTA slide");
//                             let i = await e0(e.textContent.join("\n"), n, t, e.type, o, e.index, a, r, l, "GENERATED", s, d);
//                             return {
//                                 index: e.index,
//                                 image: i
//                             }
//                         }
//                         try {
//                             let i = await e0(e.textContent.join("\n"), n, t, e.type, o, e.index, a, r, l, c, s, d);
//                             return s && !("CTA" === e.type && "PROVIDED" === c) && await s(X.configuration.credits.image), {
//                                 index: e.index,
//                                 image: i
//                             }
//                         } catch (e) {
//                             throw console.error("Error generating slide image:", e), e
//                         }
//                     });
//                     try {
//                         let e = await Promise.all(f);
//                         h.push(...e)
//                     } catch (e) {
//                         throw console.error("Error processing image chunk:", e), e
//                     }
//                 }
//                 return h
//             }
//             async function e1(e, t) {
//                 let n, o, a;
//                 let r = e => new Promise(t => setTimeout(t, e));
//                 async function i() {
//                     let o = arguments.length > 0 && void 0 !== arguments[0] ? arguments[0] : 1;
//                     try {
//                         await r(1e3);
//                         let t = await fetch("/api/slideshow/generate", {
//                             method: "POST",
//                             headers: {
//                                 "Content-Type": "application/json"
//                             },
//                             body: JSON.stringify({
//                                 slideType: e,
//                                 promptsContent: n
//                             })
//                         });
//                         if (console.log("Response status for ".concat(e, " attempt ").concat(o, ":"), t.status), !t.ok) {
//                             let n = await t.text();
//                             throw console.error("Error response for ".concat(e, ":"), n), Error("HTTP error! status: ".concat(t.status, ", body: ").concat(n))
//                         }
//                         let a = await t.json();
//                         if (console.log("Response data structure for ".concat(e, ":"), {
//                                 hasObject: !!a.object,
//                                 objectKeys: a.object ? Object.keys(a.object) : null
//                             }), !a || !a.object) throw Error("Invalid response data structure for ".concat(e));
//                         if ("HOOK" !== e || a.object.hooks) {
//                             if ("CTA" !== e || a.object.ctas) {
//                                 if (!["HOOK", "CTA"].includes(e) && (!a.object.slides || !a.object.slides[0])) throw Error("Missing slides content in response")
//                             } else throw Error("Missing ctas in response")
//                         } else throw Error("Missing hooks in response");
//                         return a
//                     } catch (n) {
//                         if (console.error("Attempt ".concat(o, " failed for ").concat(e, ":"), n), o < 3) {
//                             let e = 2e3 * o;
//                             return console.log("Retrying in ".concat(e, "ms...")), await r(e), i(o + 1)
//                         }
//                         return console.log("All retries failed for ".concat(e, ", using fallback content")),
//                             function(e) {
//                                 let n = {
//                                     object: {
//                                         hooks: ["Discover something amazing.", "Get ready for a journey.", "Time for something special."],
//                                         ctas: ["Check link in bio", "Link in bio"],
//                                         slides: [{
//                                             content: "Interesting insights about ".concat(t.slideshowTopic || "this topic", " coming up...")
//                                         }]
//                                     }
//                                 };
//                                 return console.log("Generated fallback content for ".concat(e)), n
//                             }(e)
//                     }
//                 }
//                 let {
//                     template: s,
//                     tone: l,
//                     slideshowTopic: c,
//                     examples: d,
//                     specificName: h,
//                     product: u,
//                     ctaType: f,
//                     usedText: m,
//                     persona: p
//                 } = t;
//                 try {
//                     if (!(n = await eY({
//                             tone: l,
//                             slideshowTopic: c,
//                             examples: d,
//                             specificName: h,
//                             product: u,
//                             usedText: m,
//                             persona: p
//                         }, s)) || !n.slides) throw Error("Invalid prompts content structure")
//                 } catch (t) {
//                     console.error("Error generating prompts content:", t), n = {
//                         slides: {
//                             [e.toLowerCase()]: {
//                                 text: "Generate content about ".concat(c || "this topic"),
//                                 format: {}
//                             }
//                         }
//                     }
//                 }
//                 try {
//                     let t = eR(n.slides, e);
//                     o = null == t ? void 0 : t.format
//                 } catch (e) {
//                     console.error("Error getting slide format:", e), o = {}
//                 }
//                 let g = await i();
//                 try {
//                     var y, w, b, x;
//                     if ("HOOK" === e) a = (a = (null === (y = g.object) || void 0 === y ? void 0 : y.hooks) || ["Discover an inspiring story.", "Uncover hidden secrets.", "Learn something new."]).map(e => {
//                         try {
//                             e = e.replace(/\*\*/g, "").replace(/"/g, "").trim();
//                             let t = !1;
//                             for (let n of ["Here", "Here's", "This", "here", "here's"]) e.includes(n) && !t && (e = e.includes("(".concat(n)) ? e.replace(new RegExp("\\(".concat(n)), "\n\n(".concat(n)) : e.replace(new RegExp("".concat(n)), "\n\n".concat(n)), t = !0);
//                             return "hustlers" === s && (e = "".concat(e, "\n\nPart. ").concat(Math.floor(20 * Math.random()) + 1)), e_(e, 24, "rectangle")
//                         } catch (e) {
//                             return console.error("Error processing hook:", e), e_("Discover something amazing", 24, "rectangle")
//                         }
//                     });
//                     else if ("CTA" === e) {
//                         a = (null === (w = g.object) || void 0 === w ? void 0 : w.ctas) || ["Check link in bio", "Link in bio"];
//                         let e = ["Check", "check", "link", "Link", "("],
//                             t = !1;
//                         a = a.map(n => {
//                             try {
//                                 for (let o of (n = n.replace(/\*\*/g, "").replace(/"/g, "").trim(), e)) n.includes(o) && !t && ("check" === o.toLowerCase() ? n = n.replace(new RegExp("\\(?".concat(o)), e => e.startsWith("(") ? "\n\n(".concat(o) : "\n\n".concat(o)) : "link" === o.toLowerCase() && (n = n.replace(new RegExp("\\(?".concat(o)), e => e.startsWith("(") ? "\n(".concat(o) : "\n".concat(o))), t = !0);
//                                 return e_(n, 24, "rectangle")
//                             } catch (e) {
//                                 return console.error("Error processing CTA:", e), e_("\nLink in bio", 24, "rectangle")
//                             }
//                         })
//                     } else {
//                         let e = (null === (b = g.object) || void 0 === b ? void 0 : b.slides) || [{
//                                 content: "More details coming soon..."
//                             }],
//                             t = (null === (x = e[0]) || void 0 === x ? void 0 : x.content) || "Learning about ".concat(c || "this topic", "...");
//                         try {
//                             let e = t.replace(/\*\*/g, "").replace(/"/g, "");
//                             "hustlers" === s && (e = e.replace(/-/g, "\n\n-")), a = [e_(e, 24, "rectangle")]
//                         } catch (e) {
//                             console.error("Error processing slide content:", e), a = [e_("Interesting insights about ".concat(c || "this topic", "..."), 24, "rectangle")]
//                         }
//                     }
//                 } catch (e) {
//                     console.error("Error processing slide result:", e), a = [e_("Content coming soon...", 24, "rectangle")]
//                 }
//                 return {
//                     text: a,
//                     format: o || {}
//                 }
//             }
//             var e4 = n(42477),
//                 e8 = n(30690),
//                 e5 = n(16710),
//                 e3 = e => {
//                     let {
//                         setSlideShowItems: t,
//                         onGenerated: n
//                     } = e, {
//                         userId: o,
//                         subscriptionTier: a
//                     } = (0, et.a)(), {
//                         products: r,
//                         currentProduct: i,
//                         setCurrentProduct: s
//                     } = (0, e5.r)(), {
//                         credits: l,
//                         updateCredits: d,
//                         refreshCredits: f
//                     } = (0, ee.B)(), {
//                         isGenerating: m,
//                         setIsGenerating: b,
//                         aspectRatio: x,
//                         setSlideshowProgressMessage: v
//                     } = (0, F.r)(), {
//                         setCurrentSlideshow: N
//                     } = (0, k.h)(), {
//                         slug: E
//                     } = (0, u.useParams)();
//                     (0, h.useEffect)(() => {
//                         i && en(i.name)
//                     }, [i]);
//                     let S = l <= 0,
//                         j = {
//                             tone: "NEUTRAL",
//                             model: eu.l8[1].value,
//                             length: "LONG",
//                             ctaType: "PROVIDED",
//                             topicPrompt: "",
//                             gender: "RANDOM",
//                             age: "RANDOM",
//                             race: "RANDOM",
//                             isDemographicsExpanded: !1,
//                             isCustomParametersExpanded: !0
//                         },
//                         [C, M] = (0, h.useState)(j.tone),
//                         [A, O] = (0, h.useState)(j.model),
//                         [D, G] = (0, h.useState)(j.length),
//                         [R, _] = (0, h.useState)(j.ctaType),
//                         [P, H] = (0, h.useState)(j.ctaType),
//                         [U, B] = (0, h.useState)(j.topicPrompt),
//                         [q, z] = (0, h.useState)(j.gender),
//                         [W, Z] = (0, h.useState)(j.age),
//                         [Y, J] = (0, h.useState)(j.race),
//                         [V, Q] = (0, h.useState)(j.isDemographicsExpanded),
//                         [K, X] = (0, h.useState)(j.isCustomParametersExpanded),
//                         [$, en] = (0, h.useState)(""),
//                         eo = () => {
//                             M(j.tone), _(j.ctaType), H(j.ctaType), B(j.topicPrompt), z(j.gender), Z(j.age), J(j.race), Q(j.isDemographicsExpanded), X(j.isCustomParametersExpanded)
//                         },
//                         ea = (0, h.useMemo)(() => [...eu.l8.filter(e => !e.value.startsWith("weight_")), {
//                             value: "weight",
//                             label: "Weight Loss"
//                         }], []),
//                         er = (0, h.useMemo)(() => "weight_long" === A || "weight_short" === A, [A]),
//                         ei = e => {
//                             "weight" === e ? O("LONG" === D ? "weight_long" : "weight_short") : O(e)
//                         };
//                     (0, h.useEffect)(() => {
//                         er && O("LONG" === D ? "weight_long" : "weight_short")
//                     }, [D, er]);
//                     let es = async () => {
//                         if (!r || 0 === r.length) {
//                             alert("No products available. Please add products before generating a slideshow.");
//                             return
//                         }
//                         if (!i) {
//                             alert("Please select a product before generating the slideshow.");
//                             return
//                         }
//                         b(!0);
//                         try {
//                             let r = async e => {
//                                 try {
//                                     await d(e, o, a), await f(o, a)
//                                 } catch (e) {
//                                     throw e
//                                 }
//                             }, c = e$(o, E, x, A, r, U || void 0, i, C, "RANDOM" === q ? void 0 : q, "RANDOM" === Y ? void 0 : Y, "RANDOM" === W ? void 0 : W, {
//                                 image: R,
//                                 text: P
//                             }), h = null;
//                             for await (let e of c)
//                             "PROGRESS" === e.type ? v("".concat(Math.round(e.slideNumber / e.totalSlides * 100), "% completed")) : "RESULT" === e.type && (h = e.slideshow);
//                             if (h && h.slides) {
//                                 var e, s, l;
//                                 let r = h;
//                                 if ("PROVIDED" === P && (null == i ? void 0 : null === (e = i.ctas) || void 0 === e ? void 0 : e[0])) {
//                                     let e = h.slides.length - 1,
//                                         t = [...h.slides];
//                                     (null === (l = t[e]) || void 0 === l ? void 0 : null === (s = l.textContent) || void 0 === s ? void 0 : s[0]) && (t[e] = {
//                                         ...t[e],
//                                         textContent: [{
//                                             ...t[e].textContent[0],
//                                             text: i.ctas[0]
//                                         }]
//                                     }), r = {
//                                         ...h,
//                                         slides: t
//                                     }
//                                 }
//                                 if (N({
//                                         ...h
//                                     }), t([...h.slides]), await f(o, a), n(r.hooks || [], r.ctas || [], r.slides), r.id) await (0, p.Uq)({
//                                     ...r
//                                 });
//                                 else {
//                                     let e = await (0, p.ZE)({
//                                         ...r,
//                                         user_id: o,
//                                         folder_id: r.folder_id || null,
//                                         hooks: r.hooks || [],
//                                         ctas: r.ctas || []
//                                     });
//                                     N(e[0])
//                                 }
//                                 eo(), e4.ZP.capture("slideshow_generation", {
//                                     model: A,
//                                     product: i,
//                                     slidesCount: r.slides.length,
//                                     timestamp: new Date().toISOString()
//                                 })
//                             } else throw Error("Failed to generate slideshow")
//                         } catch (t) {
//                             let e = t instanceof Error ? t.message : "Unknown error occurred";
//                             e4.ZP.capture("slideshow_generation_error", {
//                                 error: e,
//                                 timestamp: new Date().toISOString()
//                             }), console.error("Error generating slideshow:", t), alert("An error occurred while generating the slideshow. Please try again."), await f(o, a)
//                         } finally {
//                             b(!1), v(null)
//                         }
//                     }, el = (e, t) => {
//                         switch (e) {
//                             case "gender":
//                                 z(t);
//                                 break;
//                             case "age":
//                                 Z(t);
//                                 break;
//                             case "race":
//                                 J(t)
//                         }
//                     };
//                     return (0, c.jsxs)("div", {
//                         children: [(0, c.jsxs)("div", {
//                             className: "mb-4 border p-4 rounded-lg",
//                             children: [(0, c.jsx)("h6", {
//                                 className: "mb-4 text-md font-medium",
//                                 children: "Parameters"
//                             }), (0, c.jsx)("div", {
//                                 className: "flex flex-row gap-16 items-end",
//                                 children: (0, c.jsxs)("div", {
//                                     className: "flex flex-row justify-start items-end gap-4 mb-4",
//                                     children: [(0, c.jsxs)("div", {
//                                         className: "flex flex-col",
//                                         children: [(0, c.jsx)(ec._, {
//                                             className: "mb-2",
//                                             children: "Dimensions"
//                                         }), (0, c.jsx)(I, {
//                                             disabled: m
//                                         })]
//                                     }), (0, c.jsxs)("div", {
//                                         className: "w-56",
//                                         children: [(0, c.jsx)(ec._, {
//                                             className: "mb-4",
//                                             children: "Product"
//                                         }), (0, c.jsxs)(w.Ph, {
//                                             onValueChange: e => {
//                                                 en(e), s(r.find(t => t.name === e) || null)
//                                             },
//                                             disabled: m,
//                                             children: [(0, c.jsx)(w.i4, {
//                                                 children: (0, c.jsx)(w.ki, {
//                                                     placeholder: "Select a product"
//                                                 })
//                                             }), (0, c.jsx)(w.Bw, {
//                                                 children: (0, c.jsxs)(w.DI, {
//                                                     children: [(0, c.jsx)(w.n5, {
//                                                         className: "cursor-default",
//                                                         children: "Products"
//                                                     }), r.map(e => (0, c.jsx)(w.Ql, {
//                                                         value: e.name,
//                                                         className: "cursor-pointer",
//                                                         children: e.name
//                                                     }, e.id))]
//                                                 })
//                                             })]
//                                         })]
//                                     })]
//                                 })
//                             }), (0, c.jsxs)("div", {
//                                 className: "mb-4",
//                                 children: [(0, c.jsxs)(ec._, {
//                                     htmlFor: "template",
//                                     className: "flex flex-row items-center",
//                                     children: ["Template", " ", (0, c.jsxs)(T.Vq, {
//                                         children: [(0, c.jsx)(T.hg, {
//                                             asChild: !0,
//                                             children: (0, c.jsx)("div", {
//                                                 children: (0, c.jsx)(e8.Z, {
//                                                     className: "h-4 w-4 text-slate-500 hover:text-slate-900 transition-colors ml-1 cursor-pointer"
//                                                 })
//                                             })
//                                         }), (0, c.jsx)(T.cZ, {
//                                             className: "w-[90vw] sm:max-w-[80vw] md:max-w-[70vw] lg:max-w-[1200px]",
//                                             children: (0, c.jsx)(ey.Z, {})
//                                         })]
//                                     })]
//                                 }), (0, c.jsx)("div", {
//                                     className: "flex flex-wrap gap-2 mt-2",
//                                     children: ea.map(e => (0, c.jsx)(g.z, {
//                                         variant: "weight" === e.value && er || A === e.value ? "default" : "outline",
//                                         className: "weight" === e.value && er || A === e.value ? "bg-pink-600 hover:bg-pink-700 text-white" : "border-gray-200 text-black",
//                                         onClick: () => ei(e.value),
//                                         disabled: m,
//                                         children: e.label
//                                     }, e.value))
//                                 })]
//                             })]
//                         }), (0, c.jsxs)("div", {
//                             className: "mb-4 border p-4 rounded-lg",
//                             children: [(0, c.jsxs)("div", {
//                                 className: "flex justify-between items-center mb-4",
//                                 children: [(0, c.jsx)("h6", {
//                                     className: "text-md font-medium",
//                                     children: "Customize"
//                                 }), (0, c.jsx)("div", {
//                                     className: "flex items-center"
//                                 })]
//                             }), K && (0, c.jsxs)("div", {
//                                 children: [(0, c.jsxs)("div", {
//                                     className: "flex flex-row align-start gap-8",
//                                     children: [(0, c.jsxs)("div", {
//                                         className: "mb-4",
//                                         children: [(0, c.jsxs)(ec._, {
//                                             htmlFor: "tone",
//                                             className: "flex flex-row items-center",
//                                             children: ["Mode", " ", (0, c.jsx)(ef, {
//                                                 children: (0, c.jsxs)(em, {
//                                                     children: [(0, c.jsx)(ep, {
//                                                         children: (0, c.jsx)(e8.Z, {
//                                                             className: "h-4 w-4 text-slate-500 hover:text-slate-900 transition-colors ml-1"
//                                                         })
//                                                     }), (0, c.jsx)(eg, {
//                                                         children: (0, c.jsx)("p", {
//                                                             className: "text-sm",
//                                                             children: "Spicy mode is more controversial"
//                                                         })
//                                                     })]
//                                                 })
//                                             })]
//                                         }), (0, c.jsx)("div", {
//                                             className: "mt-2",
//                                             children: (0, c.jsxs)("div", {
//                                                 className: "relative inline-flex items-center bg-gray-200 rounded-md w-48 h-8 ".concat(m ? "pointer-events-none" : "cursor-pointer"),
//                                                 children: [(0, c.jsx)(ed.r, {
//                                                     checked: "NEUTRAL" === C,
//                                                     onCheckedChange: e => {
//                                                         m || M(e ? "NEUTRAL" : "SPICY")
//                                                     },
//                                                     disabled: m
//                                                 }), (0, c.jsx)("div", {
//                                                     className: "absolute h-full w-1/2 bg-pink-600 rounded-md transition-all duration-200 ease-in-out z-10 ".concat("NEUTRAL" === C ? "left-0" : "left-1/2")
//                                                 }), (0, c.jsxs)("div", {
//                                                     className: "absolute inset-0 flex z-20",
//                                                     children: [(0, c.jsx)("div", {
//                                                         className: "flex-1 flex items-center justify-center",
//                                                         children: (0, c.jsx)("span", {
//                                                             className: "text-xs font-medium transition-colors duration-200 ".concat("NEUTRAL" === C ? "text-white" : "text-gray-500"),
//                                                             children: "Neutral \uD83D\uDE10"
//                                                         })
//                                                     }), (0, c.jsx)("div", {
//                                                         className: "flex-1 flex items-center justify-center",
//                                                         children: (0, c.jsx)("span", {
//                                                             className: "text-xs font-medium transition-colors duration-200 ".concat("SPICY" === C ? "text-white" : "text-gray-500"),
//                                                             children: "Spicy \uD83C\uDF36️"
//                                                         })
//                                                     })]
//                                                 }), (0, c.jsx)(ed.r, {
//                                                     checked: "NEUTRAL" === C,
//                                                     onCheckedChange: e => {
//                                                         m || M(e ? "NEUTRAL" : "SPICY")
//                                                     },
//                                                     className: "absolute inset-0 w-full h-full opacity-0 z-30",
//                                                     disabled: m
//                                                 })]
//                                             })
//                                         })]
//                                     }), (0, c.jsxs)("div", {
//                                         className: "mb-4",
//                                         children: [(0, c.jsxs)(ec._, {
//                                             htmlFor: "tone",
//                                             className: "flex flex-row items-center mb-2",
//                                             children: ["Call to Action Image", (0, c.jsx)(ef, {
//                                                 children: (0, c.jsxs)(em, {
//                                                     children: [(0, c.jsx)(ep, {
//                                                         children: (0, c.jsx)(e8.Z, {
//                                                             className: "h-4 w-4 text-slate-500 hover:text-slate-900 transition-colors ml-1"
//                                                         })
//                                                     }), (0, c.jsx)(eg, {
//                                                         children: (0, c.jsxs)("p", {
//                                                             className: "text-sm text-center",
//                                                             children: ['"Generated" creates an AI image.', (0, c.jsx)("br", {}), '"Provided" uses your product image.']
//                                                         })
//                                                     })]
//                                                 })
//                                             })]
//                                         }), (0, c.jsx)("div", {
//                                             className: "",
//                                             children: (0, c.jsxs)("div", {
//                                                 className: "relative inline-flex items-center bg-gray-200 rounded-md w-48 h-8 ".concat(m ? "pointer-events-none" : "cursor-pointer"),
//                                                 children: [(0, c.jsx)("div", {
//                                                     className: "absolute h-full w-1/2 bg-pink-600 rounded-md transition-all duration-200 ease-in-out z-10 ".concat("GENERATED" === R ? "left-0" : "left-1/2")
//                                                 }), (0, c.jsxs)("div", {
//                                                     className: "absolute inset-0 flex z-20",
//                                                     children: [(0, c.jsx)("div", {
//                                                         className: "flex-1 flex items-center justify-center",
//                                                         children: (0, c.jsx)("span", {
//                                                             className: "text-xs font-medium transition-colors duration-200 ".concat("GENERATED" === R ? "text-white" : "text-gray-500"),
//                                                             children: "Generated"
//                                                         })
//                                                     }), (0, c.jsx)("div", {
//                                                         className: "flex-1 flex items-center justify-center",
//                                                         children: (0, c.jsx)("span", {
//                                                             className: "text-xs font-medium transition-colors duration-200 ".concat("PROVIDED" === R ? "text-white" : "text-gray-500"),
//                                                             children: "Provided"
//                                                         })
//                                                     })]
//                                                 }), (0, c.jsx)(ed.r, {
//                                                     checked: "GENERATED" === R,
//                                                     onCheckedChange: e => {
//                                                         m || _(e ? "GENERATED" : "PROVIDED")
//                                                     },
//                                                     className: "absolute inset-0 w-full h-full opacity-0 z-30",
//                                                     disabled: m
//                                                 })]
//                                             })
//                                         })]
//                                     }), (0, c.jsxs)("div", {
//                                         className: "mb-4",
//                                         children: [(0, c.jsxs)(ec._, {
//                                             htmlFor: "tone",
//                                             className: "flex flex-row items-center mb-2",
//                                             children: ["Call to Action Text", (0, c.jsx)(ef, {
//                                                 children: (0, c.jsxs)(em, {
//                                                     children: [(0, c.jsx)(ep, {
//                                                         children: (0, c.jsx)(e8.Z, {
//                                                             className: "h-4 w-4 text-slate-500 hover:text-slate-900 transition-colors ml-1"
//                                                         })
//                                                     }), (0, c.jsx)(eg, {
//                                                         children: (0, c.jsxs)("p", {
//                                                             className: "text-sm text-center",
//                                                             children: ['"Generated" creates an AI text.', (0, c.jsx)("br", {}), '"Provided" uses your product text.']
//                                                         })
//                                                     })]
//                                                 })
//                                             })]
//                                         }), (0, c.jsx)("div", {
//                                             className: "",
//                                             children: (0, c.jsxs)("div", {
//                                                 className: "relative inline-flex items-center bg-gray-200 rounded-md w-48 h-8 ".concat(m ? "pointer-events-none" : "cursor-pointer"),
//                                                 children: [(0, c.jsx)("div", {
//                                                     className: "absolute h-full w-1/2 bg-pink-600 rounded-md transition-all duration-200 ease-in-out z-10 ".concat("GENERATED" === P ? "left-0" : "left-1/2")
//                                                 }), (0, c.jsxs)("div", {
//                                                     className: "absolute inset-0 flex z-20",
//                                                     children: [(0, c.jsx)("div", {
//                                                         className: "flex-1 flex items-center justify-center",
//                                                         children: (0, c.jsx)("span", {
//                                                             className: "text-xs font-medium transition-colors duration-200 ".concat("GENERATED" === P ? "text-white" : "text-gray-500"),
//                                                             children: "Generated"
//                                                         })
//                                                     }), (0, c.jsx)("div", {
//                                                         className: "flex-1 flex items-center justify-center",
//                                                         children: (0, c.jsx)("span", {
//                                                             className: "text-xs font-medium transition-colors duration-200 ".concat("PROVIDED" === P ? "text-white" : "text-gray-500"),
//                                                             children: "Provided"
//                                                         })
//                                                     })]
//                                                 }), (0, c.jsx)(ed.r, {
//                                                     checked: "GENERATED" === P,
//                                                     onCheckedChange: e => {
//                                                         m || H(e ? "GENERATED" : "PROVIDED")
//                                                     },
//                                                     className: "absolute inset-0 w-full h-full opacity-0 z-30",
//                                                     disabled: m
//                                                 })]
//                                             })
//                                         })]
//                                     })]
//                                 }), er && (0, c.jsxs)("div", {
//                                     className: "mb-4",
//                                     children: [(0, c.jsx)(ec._, {
//                                         htmlFor: "slideshowLength",
//                                         children: "Slide Length"
//                                     }), (0, c.jsx)("div", {
//                                         className: "mt-2",
//                                         children: (0, c.jsxs)("div", {
//                                             className: "relative inline-flex items-center bg-gray-200 rounded-md w-48 h-8 ".concat(m ? "pointer-events-none" : "cursor-pointer"),
//                                             children: [(0, c.jsx)("div", {
//                                                 className: "absolute h-full w-1/2 bg-pink-600 rounded-md transition-all duration-200 ease-in-out z-10 ".concat("SHORT" === D ? "left-0" : "left-1/2")
//                                             }), (0, c.jsxs)("div", {
//                                                 className: "absolute inset-0 flex z-20",
//                                                 children: [(0, c.jsx)("div", {
//                                                     className: "flex-1 flex items-center justify-center",
//                                                     children: (0, c.jsx)("span", {
//                                                         className: "text-xs font-medium transition-colors duration-200 ".concat("SHORT" === D ? "text-white" : "text-gray-500"),
//                                                         children: "3 slides"
//                                                     })
//                                                 }), (0, c.jsx)("div", {
//                                                     className: "flex-1 flex items-center justify-center",
//                                                     children: (0, c.jsx)("span", {
//                                                         className: "text-xs font-medium transition-colors duration-200 ".concat("LONG" === D ? "text-white" : "text-gray-500"),
//                                                         children: "6 slides"
//                                                     })
//                                                 })]
//                                             }), (0, c.jsx)(ed.r, {
//                                                 checked: "SHORT" === D,
//                                                 onCheckedChange: e => {
//                                                     m || G(e ? "SHORT" : "LONG")
//                                                 },
//                                                 className: "absolute inset-0 w-full h-full opacity-0 z-30",
//                                                 disabled: m
//                                             })]
//                                         })
//                                     })]
//                                 }), (0, c.jsxs)("div", {
//                                     className: "flex flex-row items-end gap-4",
//                                     children: [(0, c.jsxs)("div", {
//                                         className: "mb-4",
//                                         children: [(0, c.jsxs)(ec._, {
//                                             htmlFor: "tone",
//                                             className: "flex flex-row items-center",
//                                             children: ["Tone of Voice", (0, c.jsx)(ef, {
//                                                 children: (0, c.jsxs)(em, {
//                                                     children: [(0, c.jsx)(ep, {
//                                                         children: (0, c.jsx)(e8.Z, {
//                                                             className: "h-4 w-4 text-slate-500 hover:text-slate-900 transition-colors ml-1"
//                                                         })
//                                                     }), (0, c.jsx)(eg, {
//                                                         children: (0, c.jsx)("p", {
//                                                             className: "text-sm",
//                                                             children: "Voice is tailored towards the selected age group. (eg. Gen-Z uses more slang)"
//                                                         })
//                                                     })]
//                                                 })
//                                             })]
//                                         }), (0, c.jsx)("div", {
//                                             className: "flex flex-wrap gap-2 mt-2",
//                                             children: (0, c.jsxs)(w.Ph, {
//                                                 value: W,
//                                                 onValueChange: e => el("age", e),
//                                                 disabled: m,
//                                                 children: [(0, c.jsx)(w.i4, {
//                                                     className: "w-[180px]",
//                                                     children: (0, c.jsx)(w.ki, {
//                                                         placeholder: "Select age range"
//                                                     })
//                                                 }), (0, c.jsx)(w.Bw, {
//                                                     children: eu.IF.map(e => (0, c.jsx)(w.Ql, {
//                                                         value: e.value,
//                                                         className: "cursor-pointer",
//                                                         children: e.label
//                                                     }, e.value))
//                                                 })]
//                                             })
//                                         })]
//                                     }), (0, c.jsxs)("div", {
//                                         className: "mb-4",
//                                         children: [(0, c.jsx)(ec._, {
//                                             htmlFor: "gender",
//                                             children: "Gender"
//                                         }), (0, c.jsx)("div", {
//                                             className: "flex flex-wrap gap-2 mt-2",
//                                             children: (0, c.jsxs)(w.Ph, {
//                                                 value: q,
//                                                 onValueChange: e => el("gender", e),
//                                                 disabled: m,
//                                                 children: [(0, c.jsx)(w.i4, {
//                                                     className: "w-[180px]",
//                                                     children: (0, c.jsx)(w.ki, {
//                                                         placeholder: "Select Gender"
//                                                     })
//                                                 }), (0, c.jsx)(w.Bw, {
//                                                     children: eu.P3.map(e => (0, c.jsx)(w.Ql, {
//                                                         value: e.value,
//                                                         className: "cursor-pointer",
//                                                         children: e.label
//                                                     }, e.value))
//                                                 })]
//                                             })
//                                         })]
//                                     }), (0, c.jsxs)("div", {
//                                         className: "mb-4",
//                                         children: [(0, c.jsx)(ec._, {
//                                             htmlFor: "race",
//                                             children: "Race"
//                                         }), (0, c.jsx)("div", {
//                                             className: "flex flex-wrap gap-2 mt-2",
//                                             children: (0, c.jsxs)(w.Ph, {
//                                                 value: Y,
//                                                 onValueChange: e => el("race", e),
//                                                 disabled: m,
//                                                 children: [(0, c.jsx)(w.i4, {
//                                                     className: "w-[180px]",
//                                                     children: (0, c.jsx)(w.ki, {
//                                                         placeholder: "Select Race"
//                                                     })
//                                                 }), (0, c.jsx)(w.Bw, {
//                                                     children: eu.Bg.map(e => (0, c.jsx)(w.Ql, {
//                                                         value: e.value,
//                                                         className: "cursor-pointer",
//                                                         children: e.label
//                                                     }, e.value))
//                                                 })]
//                                             })
//                                         })]
//                                     })]
//                                 }), (0, c.jsxs)("div", {
//                                     className: "mb-4",
//                                     children: [(0, c.jsx)(ec._, {
//                                         htmlFor: "topicPrompt",
//                                         children: "Custom Topic (leave blank for autogeneration)"
//                                     }), (0, c.jsx)(y.I, {
//                                         id: "topicPrompt",
//                                         className: "mt-2",
//                                         value: U,
//                                         onChange: e => B(e.target.value),
//                                         placeholder: "a victoria secret model spills her secrets",
//                                         disabled: m
//                                     })]
//                                 })]
//                             })]
//                         }), (0, c.jsx)(g.z, {
//                             className: "bg-pink-600 hover:bg-pink-700 w-full mt-4 mb-4 disabled:opacity-50 disabled:cursor-not-allowed",
//                             onClick: es,
//                             disabled: m || S || !$ || !i || !(null == r ? void 0 : r.length),
//                             children: S ? "You are out of credits" : $ && i ? m ? (0, c.jsxs)("span", {
//                                 className: "flex items-center justify-center",
//                                 children: [(0, c.jsx)(L.Z, {
//                                     className: "animate-spin mr-2",
//                                     size: 16
//                                 }), "Generating"]
//                             }) : "Generate" : "Select a product to generate"
//                         }), (0, c.jsx)("p", {
//                             className: "text-[11px] text-gray-500 text-center",
//                             children: "AutoSlides is not liable or responsible for any of the content, claims, or ideas you create or share using our software."
//                         })]
//                     })
//                 },
//                 e6 = n(36013),
//                 e7 = n(55950),
//                 e9 = n(96273),
//                 te = n(14392),
//                 tt = n(42421),
//                 tn = n(90399),
//                 to = n(93146),
//                 ta = e => {
//                     var t;
//                     let {
//                         item: n,
//                         index: o,
//                         handleImageChange: a,
//                         handleTextChange: r,
//                         handleDeleteItem: i,
//                         moveSlide: s,
//                         slideShowItems: l,
//                         isMoving: d,
//                         onClick: h
//                     } = e, u = e => {
//                         var t;
//                         r(o, (null === (t = n.textContent) || void 0 === t ? void 0 : t.filter((t, n) => n !== e)) || [])
//                     }, f = (e, t) => {
//                         var a;
//                         let i = e => {
//                                 let t = [];
//                                 for (let n = 0; n < e.length; n += 25) t.push(e.slice(n, n + 25));
//                                 return t
//                             },
//                             s = t.split("\n").flatMap(e => e.length <= 25 ? [e] : i(e)).join("\n");
//                         r(o, (null === (a = n.textContent) || void 0 === a ? void 0 : a.map((t, n) => n === e ? {
//                             ...t,
//                             text: s
//                         } : t)) || [])
//                     };
//                     return (0, c.jsxs)(e6.Zb, {
//                         className: "flex flex-row p-6 mb-4 relative card ".concat(d ? "moving" : ""),
//                         onClick: h,
//                         children: [(0, c.jsxs)("div", {
//                             className: "mr-8 cursor-pointer",
//                             children: [(0, c.jsx)("label", {
//                                 htmlFor: "file-upload-".concat(n.id),
//                                 className: "block w-[120px] h-[178px] cursor-pointer bg-gray-100 border-2 border-dashed border-gray-200 rounded-lg flex items-center justify-center ".concat(n.backgroundImageSrc ? "" : "hover:bg-gray-200"),
//                                 style: {
//                                     aspectRatio: "9/16"
//                                 },
//                                 children: n.backgroundImageSrc ? (0, c.jsx)("img", {
//                                     src: n.backgroundImageSrc instanceof File ? URL.createObjectURL(n.backgroundImageSrc) : n.backgroundImageSrc,
//                                     alt: "Selected",
//                                     className: "w-full h-full object-cover"
//                                 }) : (0, c.jsxs)("span", {
//                                     className: "text-gray-400 flex flex-col items-center",
//                                     children: [(0, c.jsx)(A.Z, {}), "Image"]
//                                 })
//                             }), (0, c.jsx)("input", {
//                                 id: "file-upload-".concat(n.id),
//                                 type: "file",
//                                 className: "hidden",
//                                 onChange: e => a(o, e)
//                             })]
//                         }), (0, c.jsxs)("div", {
//                             className: "flex flex-col justify-between w-full",
//                             children: [(0, c.jsxs)("div", {
//                                 children: [null === (t = n.textContent) || void 0 === t ? void 0 : t.map((e, t) => (0, c.jsxs)("div", {
//                                     className: "flex items-center mb-2",
//                                     children: [(0, c.jsx)(to.g, {
//                                         value: e.text,
//                                         onChange: e => f(t, e.target.value),
//                                         className: "w-full mr-2",
//                                         placeholder: "Text Line ".concat(t + 1)
//                                     }), (0, c.jsx)(g.z, {
//                                         variant: "outline",
//                                         size: "icon",
//                                         onClick: () => u(t),
//                                         children: (0, c.jsx)(e7.Z, {
//                                             className: "h-4 w-4"
//                                         })
//                                     })]
//                                 }, t)), (0, c.jsxs)(g.z, {
//                                     variant: "outline",
//                                     size: "sm",
//                                     onClick: () => {
//                                         r(o, [...n.textContent || [], {
//                                             text: "",
//                                             format: {
//                                                 contentType: "text",
//                                                 textStyle: "default",
//                                                 size: 17,
//                                                 textColor: "#000000",
//                                                 font: "'Proxima Nova', sans-serif",
//                                                 positionType: "grid",
//                                                 position: "center-center"
//                                             }
//                                         }])
//                                     },
//                                     className: "mt-2",
//                                     children: [(0, c.jsx)(e9.Z, {
//                                         className: "h-4 w-4 mr-2"
//                                     }), " Add Text Line"]
//                                 })]
//                             }), (0, c.jsxs)("div", {
//                                 className: "flex justify-between mt-4",
//                                 children: [(0, c.jsxs)("div", {
//                                     children: [(0, c.jsx)(g.z, {
//                                         variant: "outline",
//                                         onClick: () => s(o, -1),
//                                         disabled: 0 === o,
//                                         children: (0, c.jsx)(te.Z, {
//                                             width: 16
//                                         })
//                                     }), (0, c.jsx)(g.z, {
//                                         variant: "outline",
//                                         onClick: () => s(o, 1),
//                                         disabled: o === l.length - 1,
//                                         children: (0, c.jsx)(tt.Z, {
//                                             width: 16
//                                         })
//                                     })]
//                                 }), (0, c.jsx)(g.z, {
//                                     className: "bg-pink-600 hover:bg-pink-700 disabled:opacity-50 disabled:cursor-not-allowed",
//                                     onClick: () => i(o),
//                                     disabled: 1 === l.length,
//                                     children: (0, c.jsx)(tn.Z, {
//                                         width: 16
//                                     })
//                                 })]
//                             })]
//                         })]
//                     })
//                 };
//             let tr = e => {
//                 let {
//                     slideShowItems: t,
//                     setSlideShowItems: n
//                 } = e, {
//                     currentSlideIndex: o,
//                     setCurrentSlideIndex: a
//                 } = (0, k.h)(), r = (0, h.useRef)(null), [i, s] = (0, h.useState)(null);
//                 (0, h.useEffect)(() => {
//                     0 === t.length && n([, ].fill(null).map(() => ({
//                         id: crypto.randomUUID(),
//                         version: X.configuration.versioning.slide,
//                         textContent: [{
//                             text: "",
//                             format: {
//                                 contentType: "text",
//                                 textStyle: "default",
//                                 size: 17,
//                                 textColor: "#000000",
//                                 font: "'Proxima Nova', sans-serif",
//                                 positionType: "grid",
//                                 position: "center-center",
//                                 alignment: "center"
//                             }
//                         }]
//                     })))
//                 }, [t, n]);
//                 let l = (e, o) => {
//                         let r = [...t],
//                             i = e + o;
//                         if (i >= 0 && i < r.length) {
//                             let [t] = r.splice(e, 1);
//                             r.splice(i, 0, t), s(i), n(r), setTimeout(() => s(null), 300), a(i)
//                         }
//                     },
//                     d = (e, o) => {
//                         if (o.target.files && o.target.files[0]) {
//                             let a = new FileReader;
//                             a.onload = () => {
//                                 n(t.map((t, n) => n === e ? {
//                                     ...t,
//                                     backgroundImageSrc: a.result
//                                 } : t))
//                             }, a.readAsDataURL(o.target.files[0])
//                         }
//                     },
//                     u = (e, o) => {
//                         n(t.map((t, n) => n === e ? {
//                             ...t,
//                             textContent: o.map(e => {
//                                 var t;
//                                 return {
//                                     ...e,
//                                     format: {
//                                         ...e.format,
//                                         font: (null === (t = e.format) || void 0 === t ? void 0 : t.font) || "'Proxima Nova', sans-serif"
//                                     }
//                                 }
//                             })
//                         } : t))
//                     },
//                     f = e => {
//                         n(t.filter((t, n) => n !== e)), a(Math.max(0, o - 1))
//                     };
//                 return (0, c.jsxs)("div", {
//                     className: "mt-4",
//                     children: [(0, c.jsxs)("div", {
//                         className: "flex justify-between items-center mb-4",
//                         children: [(0, c.jsx)("div", {}), (0, c.jsx)(g.z, {
//                             onClick: () => {
//                                 n([...t, {
//                                     id: (0, eu.DO)(),
//                                     version: X.configuration.versioning.slide,
//                                     textContent: [{
//                                         text: "",
//                                         format: {
//                                             contentType: "text",
//                                             textStyle: "default",
//                                             size: 17,
//                                             textColor: "#000000",
//                                             font: "'Proxima Nova', sans-serif",
//                                             positionType: "grid",
//                                             position: "center-center",
//                                             alignment: "center"
//                                         }
//                                     }]
//                                 }]), a(t.length), setTimeout(() => {
//                                     r.current && (r.current.scrollTop = r.current.scrollHeight)
//                                 }, 0)
//                             },
//                             children: "+Add Slide"
//                         })]
//                     }), (0, c.jsx)("div", {
//                         ref: r,
//                         className: "pb-36",
//                         children: t.map((e, n) => (0, c.jsx)(ta, {
//                             item: e,
//                             index: n,
//                             handleImageChange: d,
//                             handleTextChange: u,
//                             handleDeleteItem: f,
//                             moveSlide: l,
//                             slideShowItems: t,
//                             isMoving: i === n,
//                             onClick: () => {
//                                 a(n)
//                             }
//                         }, e.id))
//                     })]
//                 })
//             };
//             var ti = e => {
//                     let {
//                         hooks: t,
//                         ctas: n
//                     } = e, {
//                         currentProduct: o
//                     } = (0, e5.r)(), {
//                         slideShowItems: a,
//                         setSlideShowItems: r
//                     } = (0, k.h)(), [i, s] = (0, h.useState)(0), [l, d] = (0, h.useState)(0), [u, f] = (0, h.useState)(0), [m, p] = (0, h.useState)("PROVIDED"), g = e => {
//                         var t;
//                         return e.textContent && 1 === e.textContent.length && (null === (t = e.textContent[0]) || void 0 === t ? void 0 : t.text) === "" && !e.backgroundImageSrc
//                     };
//                     (0, h.useEffect)(() => {
//                         if (a.length > 0 && t.length > 0) {
//                             let e = [...a];
//                             e[0].textContent && e[0].textContent.length > 0 && (e[0] = {
//                                 ...e[0],
//                                 textContent: [{
//                                     ...e[0].textContent[0],
//                                     text: t[i]
//                                 }]
//                             }), r(e)
//                         }
//                     }, [t]), (0, h.useEffect)(() => {
//                         1 === a.length && g(a[0]), a.length > 1 || a.length
//                     }, [a]);
//                     let y = e => {
//                             if (s(e), a.length > 0 && t[e]) {
//                                 let n = [...a],
//                                     o = {
//                                         ...n[0]
//                                     };
//                                 o.textContent && (o.textContent = [{
//                                     ...o.textContent[0],
//                                     text: t[e]
//                                 }], n[0] = o, r(n))
//                             }
//                         },
//                         w = e => {
//                             if (d(e), a.length > 0) {
//                                 let t = [...a],
//                                     i = {
//                                         ...t[t.length - 1]
//                                     };
//                                 i.textContent && i.textContent.length > 0 && (i.textContent = [{
//                                     ...i.textContent[0],
//                                     text: "GENERATED" === m ? n[e] : (null == o ? void 0 : o.ctas[e]) || ""
//                                 }], t[t.length - 1] = i, r(t))
//                             }
//                         };
//                     return (0, c.jsxs)("div", {
//                         className: "flex flex-col h-full overflow-y-auto",
//                         children: [(0, c.jsxs)("div", {
//                             className: "flex flex-col items-start justify-center mb-4",
//                             children: [t.length > 0 && (0, c.jsx)("div", {
//                                 className: "mt-4 w-full",
//                                 children: (0, c.jsxs)("div", {
//                                     children: [(0, c.jsx)("h6", {
//                                         className: "mb-2 text-md font-medium",
//                                         children: "Hooks"
//                                     }), (0, c.jsx)("div", {
//                                         className: "space-y-2",
//                                         children: t.map((e, t) => (0, c.jsx)(e6.Zb, {
//                                             className: "cursor-pointer transition-all duration-200 hover:bg-gray-100 ".concat(t === i ? "border-2 border-pink-500 bg-gray-100" : "border border-gray-300 bg-gray-50"),
//                                             onClick: () => y(t),
//                                             children: (0, c.jsx)(e6.aY, {
//                                                 className: "p-0",
//                                                 children: (0, c.jsxs)("div", {
//                                                     className: "flex items-center",
//                                                     children: [(0, c.jsx)("div", {
//                                                         className: "flex items-center justify-center min-h-[70px] w-32 rounded-bl-md rounded-tl-md",
//                                                         children: (0, c.jsxs)("span", {
//                                                             className: "text-gray-800 font-semibold text-sm",
//                                                             children: ["Hook ", t + 1]
//                                                         })
//                                                     }), (0, c.jsx)("div", {
//                                                         className: "flex-grow p-4 flex items-center min-h-[70px]",
//                                                         children: (0, c.jsx)("p", {
//                                                             className: "text-gray-800 text-sm",
//                                                             children: e
//                                                         })
//                                                     })]
//                                                 })
//                                             })
//                                         }, t))
//                                     })]
//                                 })
//                             }), n.length > 0 && (() => {
//                                 let e = "GENERATED" === m ? n : (null == o ? void 0 : o.ctas) || [];
//                                 return null == o || o.images, (0, c.jsx)("div", {
//                                     className: "mt-8 w-full",
//                                     children: (0, c.jsxs)("div", {
//                                         className: "flex flex-col space-y-4 w-full",
//                                         children: [(0, c.jsxs)("div", {
//                                             className: "flex items-center justify-between w-full",
//                                             children: [(0, c.jsx)("h6", {
//                                                 className: "text-md font-medium",
//                                                 children: "Call to Action"
//                                             }), (0, c.jsxs)("div", {
//                                                 className: "relative inline-flex items-center bg-gray-200 rounded-md w-48 h-8",
//                                                 children: [(0, c.jsx)("div", {
//                                                     className: "absolute h-full w-1/2 bg-pink-600 rounded-md transition-all duration-200 ease-in-out pointer-events-none z-10 ".concat("GENERATED" === m ? "left-0" : "left-1/2")
//                                                 }), (0, c.jsxs)("div", {
//                                                     className: "absolute inset-0 flex pointer-events-none z-20",
//                                                     children: [(0, c.jsx)("div", {
//                                                         className: "flex-1 flex items-center justify-center",
//                                                         children: (0, c.jsx)("span", {
//                                                             className: "text-xs font-medium transition-colors duration-200 ".concat("GENERATED" === m ? "text-white" : "text-gray-500"),
//                                                             children: "Generated"
//                                                         })
//                                                     }), (0, c.jsx)("div", {
//                                                         className: "flex-1 flex items-center justify-center",
//                                                         children: (0, c.jsx)("span", {
//                                                             className: "text-xs font-medium transition-colors duration-200 ".concat("PROVIDED" === m ? "text-white" : "text-gray-500"),
//                                                             children: "Provided"
//                                                         })
//                                                     })]
//                                                 }), (0, c.jsx)(ed.r, {
//                                                     checked: "GENERATED" === m,
//                                                     onCheckedChange: e => p(e ? "GENERATED" : "PROVIDED"),
//                                                     className: "absolute inset-0 w-full h-full cursor-pointer z-30 opacity-0"
//                                                 })]
//                                             })]
//                                         }), (0, c.jsx)("div", {
//                                             className: "space-y-2 mt-4 w-full",
//                                             children: e.map((e, t) => (0, c.jsx)(e6.Zb, {
//                                                 className: "w-full cursor-pointer transition-all duration-200 hover:bg-gray-100 ".concat(t === l ? "border-2 border-pink-500 bg-gray-100" : "border border-gray-300 bg-gray-50"),
//                                                 onClick: () => w(t),
//                                                 children: (0, c.jsx)(e6.aY, {
//                                                     className: "p-0 w-full",
//                                                     children: (0, c.jsxs)("div", {
//                                                         className: "flex items-center w-full",
//                                                         children: [(0, c.jsx)("div", {
//                                                             className: "flex items-center justify-center min-h-[70px] w-32 rounded-bl-md rounded-tl-md shrink-0",
//                                                             children: (0, c.jsxs)("span", {
//                                                                 className: "text-gray-800 font-semibold text-sm",
//                                                                 children: ["Cta ", t + 1]
//                                                             })
//                                                         }), (0, c.jsx)("div", {
//                                                             className: "flex-grow p-4 flex items-center min-h-[70px]",
//                                                             children: (0, c.jsx)("p", {
//                                                                 className: "text-gray-800 text-sm w-full",
//                                                                 children: e
//                                                             })
//                                                         })]
//                                                     })
//                                                 })
//                                             }, t))
//                                         })]
//                                     })
//                                 })
//                             })()]
//                         }), (0, c.jsx)(tr, {
//                             slideShowItems: a,
//                             setSlideShowItems: r
//                         })]
//                     })
//                 },
//                 ts = n(52448),
//                 tl = () => {
//                     var e, t, n, o, a, r, i, s, l, d, u, f, m, p, g, b, x, v, N, I, T, E;
//                     let {
//                         slideShowItems: S,
//                         setSlideShowItems: j,
//                         currentSlideIndex: C
//                     } = (0, k.h)(), [M, A] = (0, h.useState)(0), O = S[C], D = (null == O ? void 0 : null === (e = O.textContent) || void 0 === e ? void 0 : e[M]) || {
//                         text: "",
//                         format: {}
//                     };
//                     (0, h.useEffect)(() => {
//                         var e;
//                         (null == O ? void 0 : null === (e = O.textContent) || void 0 === e ? void 0 : e[M]) || A(0)
//                     }, [C, null == O ? void 0 : O.textContent, M]);
//                     let G = e => {
//                             _({
//                                 position: e,
//                                 pos_x: void 0,
//                                 pos_y: void 0
//                             })
//                         },
//                         R = (e, t) => {
//                             _({
//                                 [e]: t,
//                                 position: void 0
//                             })
//                         },
//                         _ = e => {
//                             let t = [...S],
//                                 n = [...(null == O ? void 0 : O.textContent) || []];
//                             n[M] = {
//                                 ...D,
//                                 format: {
//                                     ...D.format,
//                                     ...e
//                                 }
//                             }, t[C] = {
//                                 ...t[C],
//                                 textContent: n
//                             }, j(t)
//                         };
//                     return (0, c.jsxs)("div", {
//                         className: "h-full w-full",
//                         children: [(0, c.jsxs)("div", {
//                             className: "mb-6 border p-4 rounded-lg",
//                             children: [(0, c.jsx)("h6", {
//                                 className: "mb-4 text-md font-medium",
//                                 children: "Select Text Element"
//                             }), (0, c.jsxs)(w.Ph, {
//                                 value: M.toString(),
//                                 onValueChange: e => A(parseInt(e)),
//                                 children: [(0, c.jsx)(w.i4, {
//                                     className: "w-full",
//                                     children: (0, c.jsx)(w.ki, {
//                                         placeholder: "Select text element to format",
//                                         children: (null == O ? void 0 : null === (o = O.textContent) || void 0 === o ? void 0 : null === (n = o[M]) || void 0 === n ? void 0 : n.text) ? "".concat(O.textContent[M].text.substring(0, 30)).concat(O.textContent[M].text.length > 30 ? "..." : "") : "No text selected"
//                                     })
//                                 }), (0, c.jsx)(w.Bw, {
//                                     children: null == O ? void 0 : null === (a = O.textContent) || void 0 === a ? void 0 : a.map((e, t) => (0, c.jsxs)(w.Ql, {
//                                         value: t.toString(),
//                                         children: [e.text.substring(0, 30), e.text.length > 30 ? "..." : ""]
//                                     }, t))
//                                 })]
//                             }), (0, c.jsxs)("div", {
//                                 className: "mt-2 text-sm text-gray-500",
//                                 children: [(null == O ? void 0 : null === (r = O.textContent) || void 0 === r ? void 0 : r.length) || 0, " text elements in this slide"]
//                             })]
//                         }), " ", (null == O ? void 0 : null === (t = O.textContent) || void 0 === t ? void 0 : t.length) > 0 ? (0, c.jsxs)("div", {
//                             className: "pb-10",
//                             children: [(0, c.jsxs)("div", {
//                                 className: "mb-4 border p-4 rounded-lg",
//                                 children: [(0, c.jsx)("h6", {
//                                     className: "mb-4 text-md font-medium",
//                                     children: "Style"
//                                 }), (0, c.jsxs)("div", {
//                                     className: "flex flex-row justify-between",
//                                     children: [(0, c.jsxs)("div", {
//                                         children: [(0, c.jsx)(ec._, {
//                                             className: "mb-2",
//                                             children: "Text Theme"
//                                         }), (0, c.jsxs)(w.Ph, {
//                                             onValueChange: e => {
//                                                 _({
//                                                     textStyle: e
//                                                 })
//                                             },
//                                             children: [(0, c.jsx)(w.i4, {
//                                                 className: "w-[180px]",
//                                                 children: (0, c.jsx)(w.ki, {
//                                                     placeholder: (null === (i = D.format) || void 0 === i ? void 0 : i.textStyle) || "default"
//                                                 })
//                                             }), (0, c.jsxs)(w.Bw, {
//                                                 children: [(0, c.jsx)(w.Ql, {
//                                                     value: "default",
//                                                     children: "Default"
//                                                 }), (0, c.jsx)(w.Ql, {
//                                                     value: "background",
//                                                     children: "Background"
//                                                 }), (0, c.jsx)(w.Ql, {
//                                                     value: "highlight",
//                                                     children: "Highlight"
//                                                 })]
//                                             })]
//                                         }), (0, c.jsxs)("div", {
//                                             className: "mt-4",
//                                             children: [(0, c.jsx)(ec._, {
//                                                 className: "mb-2",
//                                                 children: "Text Size"
//                                             }), (0, c.jsx)(y.I, {
//                                                 placeholder: "50",
//                                                 type: "number",
//                                                 min: 1,
//                                                 max: 27,
//                                                 value: (null === (s = D.format) || void 0 === s ? void 0 : s.size) || "",
//                                                 onChange: e => {
//                                                     let t = Number(e.target.value);
//                                                     isNaN(t) || _({
//                                                         size: Math.max(10, Math.min(20, t))
//                                                     })
//                                                 }
//                                             })]
//                                         }), (0, c.jsxs)("div", {
//                                             className: "mt-4",
//                                             children: [(0, c.jsx)(ec._, {
//                                                 className: "mb-2",
//                                                 children: "Font Family"
//                                             }), (0, c.jsx)(y.I, {
//                                                 placeholder: "Proxima Nova",
//                                                 type: "text",
//                                                 disabled: !0
//                                             })]
//                                         })]
//                                     }), (0, c.jsxs)("div", {
//                                         children: [(0, c.jsxs)("div", {
//                                             children: [(0, c.jsx)(ec._, {
//                                                 className: "mb-2",
//                                                 children: "Text Color"
//                                             }), (0, c.jsxs)("div", {
//                                                 className: "relative flex flex-row items-center border w-fit px-4 py-1 h-fit rounded-lg",
//                                                 children: [(0, c.jsx)(ts.Z, {
//                                                     className: "text-gray-600 mr-4",
//                                                     size: 20
//                                                 }), (0, c.jsxs)("div", {
//                                                     className: "relative",
//                                                     children: [(0, c.jsx)("input", {
//                                                         type: "color",
//                                                         value: (null === (l = D.format) || void 0 === l ? void 0 : l.textColor) || "#000000",
//                                                         onChange: e => {
//                                                             _({
//                                                                 textColor: e.target.value
//                                                             })
//                                                         },
//                                                         className: "opacity-0 absolute inset-0 w-full h-full cursor-pointer"
//                                                     }), (0, c.jsx)("div", {
//                                                         className: "flex items-center justify-center w-8 h-8 rounded-full border-2 border-gray-300 cursor-pointer",
//                                                         style: {
//                                                             backgroundColor: (null === (d = D.format) || void 0 === d ? void 0 : d.textColor) || "#000000"
//                                                         }
//                                                     })]
//                                                 })]
//                                             })]
//                                         }), (null === (u = D.format) || void 0 === u ? void 0 : u.textStyle) === "background" && (0, c.jsxs)("div", {
//                                             className: "mt-4",
//                                             children: [(0, c.jsx)(ec._, {
//                                                 className: "mb-2",
//                                                 children: "Background Color"
//                                             }), (0, c.jsxs)("div", {
//                                                 className: "relative flex flex-row items-center border w-fit px-4 py-1 h-fit rounded-lg",
//                                                 children: [(0, c.jsx)(ts.Z, {
//                                                     className: "text-gray-600 mr-4",
//                                                     size: 20
//                                                 }), (0, c.jsxs)("div", {
//                                                     className: "relative",
//                                                     children: [(0, c.jsx)("input", {
//                                                         type: "color",
//                                                         value: (null === (f = D.format) || void 0 === f ? void 0 : f.backgroundColor) || "#ffffff",
//                                                         onChange: e => {
//                                                             _({
//                                                                 backgroundColor: e.target.value
//                                                             })
//                                                         },
//                                                         className: "opacity-0 absolute inset-0 w-full h-full cursor-pointer"
//                                                     }), (0, c.jsx)("div", {
//                                                         className: "flex items-center justify-center w-8 h-8 rounded-full border-2 border-gray-300 cursor-pointer",
//                                                         style: {
//                                                             backgroundColor: (null === (m = D.format) || void 0 === m ? void 0 : m.backgroundColor) || "#ffffff"
//                                                         }
//                                                     })]
//                                                 })]
//                                             })]
//                                         }), (null === (p = D.format) || void 0 === p ? void 0 : p.textStyle) === "highlight" && (0, c.jsxs)("div", {
//                                             className: "mt-4",
//                                             children: [(0, c.jsx)(ec._, {
//                                                 className: "mb-2",
//                                                 children: "Highlight Color"
//                                             }), (0, c.jsxs)("div", {
//                                                 className: "relative flex flex-row items-center border w-fit px-4 py-1 h-fit rounded-lg",
//                                                 children: [(0, c.jsx)(ts.Z, {
//                                                     className: "text-gray-600 mr-4",
//                                                     size: 20
//                                                 }), (0, c.jsxs)("div", {
//                                                     className: "relative",
//                                                     children: [(0, c.jsx)("input", {
//                                                         type: "color",
//                                                         value: (null === (g = D.format) || void 0 === g ? void 0 : g.highlightColor) || "#ffff00",
//                                                         onChange: e => {
//                                                             _({
//                                                                 highlightColor: e.target.value
//                                                             })
//                                                         },
//                                                         className: "opacity-0 absolute inset-0 w-full h-full cursor-pointer"
//                                                     }), (0, c.jsx)("div", {
//                                                         className: "flex items-center justify-center w-8 h-8 rounded-full border-2 border-gray-300 cursor-pointer",
//                                                         style: {
//                                                             backgroundColor: (null === (b = D.format) || void 0 === b ? void 0 : b.highlightColor) || "#ffff00"
//                                                         }
//                                                     })]
//                                                 })]
//                                             })]
//                                         })]
//                                     })]
//                                 })]
//                             }), (0, c.jsxs)("div", {
//                                 className: "mb-4 border p-4 rounded-lg",
//                                 children: [(0, c.jsx)("h6", {
//                                     className: "mb-4 text-md font-medium",
//                                     children: "Alignment"
//                                 }), (0, c.jsx)("div", {
//                                     className: "flex flex-row justify-between items-center",
//                                     children: (0, c.jsxs)("div", {
//                                         children: [(0, c.jsx)(ec._, {
//                                             className: "mb-2",
//                                             children: "Text Rotation"
//                                         }), (0, c.jsx)(y.I, {
//                                             placeholder: "rotation",
//                                             type: "number",
//                                             value: (null === (x = D.format) || void 0 === x ? void 0 : x.rotation) || 0,
//                                             onChange: e => {
//                                                 let t = Number(e.target.value);
//                                                 isNaN(t) || _({
//                                                     rotation: Math.max(-360, Math.min(360, t))
//                                                 })
//                                             }
//                                         })]
//                                     })
//                                 })]
//                             }), (0, c.jsxs)("div", {
//                                 className: "mb-4 border p-4 rounded-lg",
//                                 children: [(0, c.jsx)("h6", {
//                                     className: "mb-4 text-md font-medium",
//                                     children: "Position"
//                                 }), (0, c.jsxs)("div", {
//                                     className: "flex flex-row justify-between ",
//                                     children: [(0, c.jsxs)("div", {
//                                         children: [(0, c.jsx)(ec._, {
//                                             className: "mb-2",
//                                             children: "Position Type"
//                                         }), (0, c.jsxs)(w.Ph, {
//                                             onValueChange: e => {
//                                                 let t = {
//                                                     positionType: e
//                                                 };
//                                                 "grid" === e && (t.pos_x = void 0, t.pos_y = void 0, t.position = "center-center"), "coordinate" === e && (t.position = void 0, t.pos_x = 0, t.pos_y = 0), _(t)
//                                             },
//                                             value: (null === (v = D.format) || void 0 === v ? void 0 : v.positionType) || "grid",
//                                             children: [(0, c.jsx)(w.i4, {
//                                                 className: "w-[180px]",
//                                                 children: (0, c.jsx)(w.ki, {
//                                                     placeholder: "Select position type"
//                                                 })
//                                             }), (0, c.jsxs)(w.Bw, {
//                                                 children: [(0, c.jsx)(w.Ql, {
//                                                     value: "grid",
//                                                     children: "Grid"
//                                                 }), (0, c.jsx)(w.Ql, {
//                                                     value: "coordinate",
//                                                     children: "Coordinate"
//                                                 })]
//                                             })]
//                                         })]
//                                     }), (null === (N = D.format) || void 0 === N ? void 0 : N.positionType) === "grid" && (0, c.jsxs)("div", {
//                                         className: "flex flex-col items-start",
//                                         children: [(0, c.jsx)(ec._, {
//                                             className: "mb-2",
//                                             children: "Grid Position"
//                                         }), (0, c.jsx)("div", {
//                                             className: "grid grid-cols-3 gap-2",
//                                             children: null === eu.Jp || void 0 === eu.Jp ? void 0 : eu.Jp.map(e => {
//                                                 var t;
//                                                 return (0, c.jsx)("button", {
//                                                     onClick: () => G(e),
//                                                     className: "w-8 h-8 rounded border ".concat((null === (t = D.format) || void 0 === t ? void 0 : t.position) === e ? "bg-black border-black" : "bg-transparent border-gray-300")
//                                                 }, e)
//                                             })
//                                         })]
//                                     }), (null === (I = D.format) || void 0 === I ? void 0 : I.positionType) === "coordinate" && (0, c.jsxs)("div", {
//                                         className: "flex flex-row space-x-4 ml-10",
//                                         children: [(0, c.jsxs)("div", {
//                                             children: [(0, c.jsx)(ec._, {
//                                                 className: "mb-2",
//                                                 children: "X Coordinate"
//                                             }), (0, c.jsx)(y.I, {
//                                                 type: "number",
//                                                 value: (null === (T = D.format) || void 0 === T ? void 0 : T.pos_x) || "",
//                                                 onChange: e => R("pos_x", e.target.value),
//                                                 placeholder: "10px"
//                                             })]
//                                         }), (0, c.jsxs)("div", {
//                                             children: [(0, c.jsx)(ec._, {
//                                                 className: "mb-2",
//                                                 children: "Y Coordinate"
//                                             }), (0, c.jsx)(y.I, {
//                                                 type: "number",
//                                                 value: (null === (E = D.format) || void 0 === E ? void 0 : E.pos_y) || "",
//                                                 onChange: e => R("pos_y", e.target.value),
//                                                 placeholder: "20px"
//                                             })]
//                                         })]
//                                     })]
//                                 })]
//                             })]
//                         }) : (0, c.jsx)("div", {
//                             className: "text-center p-8 text-gray-500",
//                             children: "No text elements found in this slide"
//                         })]
//                     })
//                 };
//             let tc = [{
//                 id: "freeform",
//                 label: "freeform",
//                 imgSrc: "/ai_covers/default.png"
//             }, {
//                 id: "realism",
//                 label: "realism",
//                 imgSrc: "/ai_covers/realism.jpg"
//             }, {
//                 id: "anime",
//                 label: "anime",
//                 imgSrc: "/ai_covers/anime.png"
//             }, {
//                 id: "pixar",
//                 label: "pixar",
//                 imgSrc: "/ai_covers/pixar.png"
//             }, {
//                 id: "illustration",
//                 label: "illustration",
//                 imgSrc: "/ai_covers/illustration.png"
//             }];
//             var td = () => {
//                     let {
//                         aspectRatio: e
//                     } = (0, F.r)(), {
//                         slideShowItems: t,
//                         setSlideShowItems: n,
//                         currentSlideIndex: o
//                     } = (0, k.h)(), {
//                         credits: a,
//                         updateCredits: r
//                     } = (0, ee.B)(), {
//                         userId: i,
//                         subscriptionTier: s
//                     } = (0, et.a)(), {
//                         currentProduct: l,
//                         getProductImageUrls: d
//                     } = (0, e5.r)(), [u, f] = (0, h.useState)("#ffffff"), [m, p] = (0, h.useState)(""), [w, b] = (0, h.useState)("freeform"), [x, v] = (0, h.useState)(""), [N, I] = (0, h.useState)(!1), T = (0, h.useMemo)(() => t[o], [t, o]);
//                     (0, h.useEffect)(() => {
//                         (null == T ? void 0 : T.backgroundColor) && f(T.backgroundColor)
//                     }, [T]);
//                     let E = a <= 0,
//                         S = e => {
//                             if (o < 0 || o >= t.length) return;
//                             let a = [...t];
//                             a[o] = {
//                                 ...a[o],
//                                 ...e
//                             }, n(a)
//                         },
//                         j = async t => {
//                             t.preventDefault(), I(!0);
//                             try {
//                                 let {
//                                     prompt: t,
//                                     preset: n
//                                 } = await
//                                 function(e, t) {
//                                     let n = "",
//                                         o = "",
//                                         a = "flux_schnell";
//                                     switch (t) {
//                                         case "realism":
//                                             n = "IMG_1018.CR2: quickly taken unfiltered snapchat photo of", o = "for flickrr blog 2007, 2008, 2009. Blog 2007.", a = "flux_realism";
//                                             break;
//                                         case "anime":
//                                             n = "Anime-style, vibrant colors, sharp outlines, ", o = "";
//                                             break;
//                                         case "pixar":
//                                             n = "Pixar-style, 3D animated, soft edges, cute and expressive, ", o = "";
//                                             break;
//                                         case "illustration":
//                                             n = "Hand-drawn illustration, clean lines, artistic, ", o = "";
//                                             break;
//                                         default:
//                                             return {
//                                                 prompt: e, preset: "flux_schnell"
//                                             }
//                                     }
//                                     return {
//                                         prompt: "".concat(n).concat(e).concat(o),
//                                         preset: a
//                                     }
//                                 }(x, w);
//                                 await r(X.configuration.credits.image, i, s);
//                                 let a = await eB(t, n, e);
//                                 S({
//                                     backgroundImageSrc: a,
//                                     backgroundColor: void 0
//                                 }), e4.ZP.capture("background_image_generated", {
//                                     prompt: x,
//                                     selectedPreset: w,
//                                     generatedImageUrl: a,
//                                     slideIndex: o,
//                                     timestamp: new Date().toISOString()
//                                 })
//                             } catch (e) {
//                                 console.error("Error generating image:", e), e4.ZP.capture("background_image_generation_error", {
//                                     error: e instanceof Error ? e.message : "Unknown error occurred",
//                                     prompt: x,
//                                     selectedPreset: w,
//                                     slideIndex: o,
//                                     timestamp: new Date().toISOString()
//                                 })
//                             } finally {
//                                 I(!1)
//                             }
//                         }, C = (e, t) => {
//                             S({
//                                 backgroundImageSrc: e,
//                                 backgroundColor: void 0
//                             }), e4.ZP.capture("product_image_selected_as_background", {
//                                 productId: null == l ? void 0 : l.id,
//                                 imageIndex: t,
//                                 slideIndex: o,
//                                 timestamp: new Date().toISOString()
//                             })
//                         };
//                     return (0, c.jsx)("div", {
//                         className: "h-full w-full",
//                         children: (0, c.jsxs)("div", {
//                             className: "mb-4 border p-4 rounded-lg",
//                             children: [(0, c.jsx)("h6", {
//                                 className: "mb-4 text-md font-medium",
//                                 children: "Background"
//                             }), (0, c.jsxs)("div", {
//                                 className: "flex flex-row items-center justify-between mb-4",
//                                 children: [(0, c.jsxs)("div", {
//                                     children: [(0, c.jsx)(ec._, {
//                                         className: "mb-2",
//                                         children: "Color"
//                                     }), (0, c.jsxs)("div", {
//                                         className: "relative flex flex-row items-center border w-fit px-4 py-1 h-fit rounded-lg mt-1",
//                                         children: [(0, c.jsx)(ts.Z, {
//                                             className: "text-gray-600 mr-4",
//                                             size: 20
//                                         }), (0, c.jsxs)("div", {
//                                             className: "relative",
//                                             children: [(0, c.jsx)("input", {
//                                                 type: "color",
//                                                 value: u,
//                                                 onChange: e => {
//                                                     let t = e.target.value;
//                                                     f(t), S({
//                                                         backgroundColor: t,
//                                                         backgroundImageSrc: void 0
//                                                     }), e4.ZP.capture("background_color_changed", {
//                                                         color: t,
//                                                         slideIndex: o,
//                                                         timestamp: new Date().toISOString()
//                                                     })
//                                                 },
//                                                 className: "opacity-0 absolute inset-0 w-full h-full cursor-pointer"
//                                             }), (0, c.jsx)("div", {
//                                                 className: "flex items-center justify-center w-8 h-8 rounded-full border-2 border-gray-300 cursor-pointer",
//                                                 style: {
//                                                     backgroundColor: u
//                                                 }
//                                             })]
//                                         })]
//                                     })]
//                                 }), (0, c.jsxs)("div", {
//                                     children: [(0, c.jsx)(ec._, {
//                                         htmlFor: "fileUpload",
//                                         children: "Upload Image"
//                                     }), (0, c.jsx)(y.I, {
//                                         id: "fileUpload",
//                                         type: "file",
//                                         accept: "image/*",
//                                         onChange: e => {
//                                             var t;
//                                             let n = null === (t = e.target.files) || void 0 === t ? void 0 : t[0];
//                                             if (n) {
//                                                 let e = new FileReader;
//                                                 e.onloadend = () => {
//                                                     S({
//                                                         backgroundImageSrc: e.result,
//                                                         backgroundColor: void 0
//                                                     }), e4.ZP.capture("background_image_uploaded", {
//                                                         fileName: n.name,
//                                                         fileSize: n.size,
//                                                         slideIndex: o,
//                                                         timestamp: new Date().toISOString()
//                                                     })
//                                                 }, e.readAsDataURL(n)
//                                             }
//                                         },
//                                         className: "mt-1"
//                                     })]
//                                 })]
//                             }), (0, c.jsx)("div", {
//                                 className: "mb-4",
//                                 children: (0, c.jsxs)("form", {
//                                     onSubmit: e => {
//                                         e.preventDefault(), m.trim() && (S({
//                                             backgroundImageSrc: m,
//                                             backgroundColor: void 0
//                                         }), e4.ZP.capture("background_image_set", {
//                                             imageUrl: m,
//                                             slideIndex: o,
//                                             timestamp: new Date().toISOString()
//                                         }), p(""))
//                                     },
//                                     children: [(0, c.jsx)(ec._, {
//                                         htmlFor: "backgroundImageUrl",
//                                         children: "Image URL"
//                                     }), (0, c.jsxs)("div", {
//                                         className: "flex items-center mt-1",
//                                         children: [(0, c.jsx)(y.I, {
//                                             id: "backgroundImageUrl",
//                                             value: m,
//                                             onChange: e => p(e.target.value),
//                                             placeholder: "https://example.com/image.jpg",
//                                             className: "flex-grow mr-2"
//                                         }), (0, c.jsx)(g.z, {
//                                             type: "submit",
//                                             disabled: !m.trim(),
//                                             children: "Set Image"
//                                         })]
//                                     })]
//                                 })
//                             }), (0, c.jsx)("div", {
//                                 className: "mb-4",
//                                 children: (null == l ? void 0 : l.images) && l.images.length > 0 && (0, c.jsxs)(c.Fragment, {
//                                     children: [(0, c.jsx)(ec._, {
//                                         className: "mb-2 block",
//                                         children: "Product Images"
//                                     }), (0, c.jsx)("div", {
//                                         className: "flex overflow-x-auto space-x-4 pb-4 pt-2",
//                                         children: d(l.id).map((e, t) => (0, c.jsx)("div", {
//                                             className: "flex-shrink-0 cursor-pointer group relative",
//                                             onClick: () => C(e, t),
//                                             children: (0, c.jsxs)("div", {
//                                                 className: "relative w-32 h-32 rounded-lg overflow-hidden border-2 border-transparent hover:border-pink-500 transition-all",
//                                                 children: [(0, c.jsx)("img", {
//                                                     src: e,
//                                                     alt: "Product image ".concat(t + 1),
//                                                     className: "w-full h-full object-cover"
//                                                 }), (0, c.jsx)("div", {
//                                                     className: "absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center",
//                                                     children: (0, c.jsx)("span", {
//                                                         className: "text-white text-sm font-medium",
//                                                         children: "Use Image"
//                                                     })
//                                                 })]
//                                             })
//                                         }, t))
//                                     })]
//                                 })
//                             }), (0, c.jsx)("div", {
//                                 className: "border-b border-1 my-8"
//                             }), (0, c.jsxs)("form", {
//                                 onSubmit: j,
//                                 children: [(0, c.jsxs)("div", {
//                                     className: "mb-4",
//                                     children: [(0, c.jsx)(ec._, {
//                                         htmlFor: "prompt",
//                                         children: "Generate image from prompt"
//                                     }), (0, c.jsx)(to.g, {
//                                         id: "prompt",
//                                         value: x,
//                                         onChange: e => v(e.target.value),
//                                         placeholder: "a beautiful sunset over the ocean",
//                                         className: "resize-none h-28 mt-1"
//                                     })]
//                                 }), (0, c.jsx)("h3", {
//                                     className: "text-sm font-medium text-gray-700 mb-2",
//                                     children: "Choose a generation preset"
//                                 }), (0, c.jsx)("div", {
//                                     className: "flex overflow-x-auto space-x-4 p-2 mb-4",
//                                     children: tc.map(e => (0, c.jsxs)("div", {
//                                         className: "flex-shrink-0 cursor-pointer p-2 rounded-lg border-2 ".concat(w === e.id ? "border-pink-600" : "border-transparent"),
//                                         onClick: () => b(e.id),
//                                         children: [(0, c.jsx)("img", {
//                                             src: e.imgSrc,
//                                             alt: e.label,
//                                             className: "w-20 h-20 object-cover rounded-md"
//                                         }), (0, c.jsx)("p", {
//                                             className: "text-center text-sm mt-1",
//                                             children: e.label
//                                         })]
//                                     }, e.id))
//                                 }), (0, c.jsx)(g.z, {
//                                     type: "submit",
//                                     className: "w-full bg-pink-600 hover:bg-pink-700",
//                                     disabled: N || !x.trim() || E,
//                                     children: E ? "You are out of credits" : N ? "Generating..." : "Generate Background Image"
//                                 })]
//                             })]
//                         })
//                     })
//                 },
//                 th = n(44680),
//                 tu = n(88726);
//             let tf = [{
//                 name: "Generate",
//                 icon: (0, c.jsx)(j.Z, {
//                     size: 24
//                 })
//             }, {
//                 name: "Slides",
//                 icon: (0, c.jsx)(C.Z, {
//                     size: 24
//                 })
//             }, {
//                 name: "Text",
//                 icon: (0, c.jsx)(M.Z, {
//                     size: 24
//                 })
//             }, {
//                 name: "Background",
//                 icon: (0, c.jsx)(A.Z, {
//                     size: 24
//                 })
//             }];

//             function tm(e) {
//                 let {
//                     params: t
//                 } = e, {
//                     userId: n,
//                     folders: o
//                 } = (0, et.a)(), {
//                     setAspectRatio: a
//                 } = (0, F.r)(), {
//                     setCurrentProduct: r,
//                     products: i,
//                     currentProduct: s,
//                     getProductImageUrls: l
//                 } = (0, e5.r)(), {
//                     slideShowItems: w,
//                     currentSlideIndex: b,
//                     setCurrentSlideshow: x,
//                     setSlideShowItems: v,
//                     currentSlideshow: N,
//                     handleNewSlideshow: T
//                 } = (0, k.h)(), E = (0, m.e)();
//                 (0, u.useRouter)();
//                 let [S, j] = (0, h.useState)(!0), [C, M] = (0, h.useState)(null), [A, G] = (0, h.useState)(!1), [R, _] = (0, h.useState)("Generate"), [P, L] = (0, h.useState)(!1), [H, U] = (0, h.useState)(null), [B, q] = (0, h.useState)((null == x ? void 0 : x.name) || ""), [z, W] = (0, h.useState)([]), [Z, Y] = (0, h.useState)([]), [J, V] = (0, h.useState)(o), [Q, K] = (0, h.useState)((null == N ? void 0 : N.folder_id) || null), $ = (0, f.ac)({
//                     maxWidth: 767
//                 }), [ee, eo] = (0, h.useState)(!1), [ea, er] = (0, h.useState)(!1), ei = (0, h.useMemo)(() => w, [w]), es = (0, h.useMemo)(() => w.every(e => (!e.backgroundImageSrc || "" === e.backgroundImageSrc.trim()) && (!e.textContent || 0 === e.textContent.length || e.textContent.every(e => !e.text.trim()))), [w]);
//                 (0, h.useEffect)(() => {
//                     V(o)
//                 }, [o]), (0, h.useEffect)(() => {
//                     let e = async () => {
//                         try {
//                             let e = await (0, th.xh)(n);
//                             V(e)
//                         } catch (e) {
//                             console.error("Error loading folders:", e)
//                         }
//                     };
//                     n && e()
//                 }, [n]), (0, h.useEffect)(() => {
//                     let e = e => {
//                         if (x(e), q(e.name || ""), W(e.hooks || []), Y(e.ctas || []), K(e.folder_id || null), a(e.aspect_ratio || "3:4"), "DRAFT" !== e.status || e.created_at !== new Date().toISOString() ? U(e.id) : U(null), e.product_id && i.length > 0) {
//                             let t = i.find(t => t.id === e.product_id);
//                             if (t) {
//                                 r(t);
//                                 let n = l(t.id);
//                                 v(e.slides.map((t, o) => o === e.slides.length - 1 && n.length > 0 ? {
//                                     ...t,
//                                     backgroundImageSrc: n[0],
//                                     imageSource: "product"
//                                 } : t))
//                             } else v(e.slides || [])
//                         } else v(e.slides || [])
//                     };
//                     (async () => {
//                         j(!0), M(null);
//                         let o = t.slug,
//                             a = localStorage.getItem("slideshow_".concat(o));
//                         if (a) try {
//                             let t = JSON.parse(a);
//                             e(t), j(!1);
//                             return
//                         } catch (e) {
//                             console.error("Error parsing stored slideshow:", e)
//                         }
//                         try {
//                             let {
//                                 data: t,
//                                 error: a
//                             } = await E.from("slideshows").select("*").eq("id", o).single();
//                             if (a) {
//                                 if ("PGRST116" === a.code) {
//                                     let t = T(o, n);
//                                     e(t), localStorage.setItem("slideshow_".concat(o), JSON.stringify(t))
//                                 } else M("Failed to get slideshow")
//                             } else t && (e(t), localStorage.setItem("slideshow_".concat(o), JSON.stringify(t)))
//                         } catch (e) {
//                             M("An unexpected error occurred while fetching the slideshow.")
//                         } finally {
//                             j(!1)
//                         }
//                     })()
//                 }, [t.slug, T, i, r, l, n, a]);
//                 let el = async () => {
//                     if (H && N) try {
//                         let e = await (0, p.Uq)({
//                             id: H,
//                             user_id: N.user_id,
//                             version: N.version || X.configuration.versioning.slideshow,
//                             name: B,
//                             created_at: N.created_at,
//                             updated_at: new Date().toISOString(),
//                             folder_id: Q,
//                             batch_id: N.batch_id || null,
//                             product_id: N.product_id || null,
//                             global_format: N.global_format,
//                             slides: w,
//                             hooks: z,
//                             ctas: Z,
//                             aspect_ratio: N.aspect_ratio || "3:4",
//                             status: N.status || "DRAFT"
//                         });
//                         localStorage.setItem("slideshow_".concat(H), JSON.stringify(e[0])), x(e[0]), tu.ZP.success("Slideshow updated successfully!")
//                     } catch (e) {
//                         console.error("Error updating slideshow:", e), tu.ZP.error("Failed to update slideshow.")
//                     } else er(!0)
//                 }, ec = async e => {
//                     if (!n || es || !B.trim()) {
//                         tu.ZP.error("Unable to save. Please ensure all requirements are met.");
//                         return
//                     }
//                     let t = new Date().toISOString(),
//                         o = {
//                             id: (0, eu.DO)(),
//                             user_id: n,
//                             version: X.configuration.versioning.slideshow,
//                             name: B.trim(),
//                             created_at: t,
//                             updated_at: t,
//                             folder_id: e || void 0,
//                             product_id: (null == s ? void 0 : s.id) || null,
//                             slides: w,
//                             hooks: z,
//                             ctas: Z,
//                             aspect_ratio: (null == N ? void 0 : N.aspect_ratio) || "3:4",
//                             status: "DRAFT"
//                         };
//                     (null == N ? void 0 : N.batch_id) && (o.batch_id = N.batch_id), (null == N ? void 0 : N.product_id) && (o.product_id = N.product_id), (null == N ? void 0 : N.global_format) && (o.global_format = N.global_format);
//                     try {
//                         let e = await (0, p.ZE)(o);
//                         L(!0), U(e[0].id), x(e[0]), localStorage.setItem("slideshow_".concat(e[0].id), JSON.stringify(e[0])), er(!1), tu.ZP.success("Slideshow saved successfully!")
//                     } catch (e) {
//                         console.error("Error saving the slideshow:", e), tu.ZP.error("An error occurred while saving the project.")
//                     }
//                 };
//                 return (0, c.jsxs)("div", {
//                     className: "flex flex-col h-screen",
//                     children: [(0, c.jsxs)("div", {
//                         className: "flex justify-between items-center border-b border-gray-300 p-4 fixed top-0 w-full bg-white z-10",
//                         children: [(0, c.jsxs)("div", {
//                             children: [(0, c.jsx)(y.I, {
//                                 placeholder: "Project Name",
//                                 className: "h-8 w-[420px] border-0 focus:ring-0 text-lg font-semibold",
//                                 value: B,
//                                 onChange: e => q(e.target.value)
//                             }), (0, c.jsxs)(d.default, {
//                                 href: "/",
//                                 className: "text-sm flex items-center text-gray-400",
//                                 children: [(0, c.jsx)(O.Z, {
//                                     size: 16
//                                 }), " Back to home"]
//                             })]
//                         }), (0, c.jsxs)("div", {
//                             className: "flex space-x-2",
//                             children: [(0, c.jsx)(I, {
//                                 disabled: !1
//                             }), (0, c.jsxs)(g.z, {
//                                 variant: "outline",
//                                 disabled: es,
//                                 onClick: el,
//                                 children: [(0, c.jsx)(D.Z, {
//                                     size: $ ? 20 : 16,
//                                     className: "mr-2"
//                                 }), H ? "Update" : "Save"]
//                             })]
//                         })]
//                     }), (0, c.jsxs)("div", {
//                         className: "flex w-full h-full pt-16",
//                         children: [!$ && (0, c.jsx)("div", {
//                             className: "bg-gray-100 w-1/12 flex flex-col items-center py-4 border-r border-gray-300 fixed top-16 pt-10 bottom-0",
//                             children: tf.map(e => (0, c.jsxs)("div", {
//                                 onClick: () => _(e.name),
//                                 className: "flex flex-col w-9/12 mb-2 items-center rounded-lg cursor-pointer p-4 ".concat(R === e.name ? "bg-gray-200 font-medium" : "bg-gray-100", " hover:bg-gray-200 transition-colors duration-200"),
//                                 children: [e.icon, (0, c.jsx)("span", {
//                                     className: "text-black mt-1",
//                                     children: e.name
//                                 })]
//                             }, e.name))
//                         }), (0, c.jsxs)("div", {
//                             className: "w-7/12 mt-10 px-10 ml-[9%] overflow-y-auto",
//                             children: [(0, c.jsx)("h2", {
//                                 className: "text-2xl font-semibold mb-4 z-0",
//                                 children: R
//                             }), (() => {
//                                 switch (R) {
//                                     case "Slides":
//                                         return (0, c.jsx)(ti, {
//                                             hooks: z,
//                                             ctas: Z
//                                         });
//                                     case "Generate":
//                                         return (0, c.jsx)(e3, {
//                                             setSlideShowItems: v,
//                                             onGenerated: (e, t, n) => {
//                                                 var o, a, r, i;
//                                                 W(e), Y(t);
//                                                 let s = [...n];
//                                                 e.length > 0 && (null === (a = s[0]) || void 0 === a ? void 0 : null === (o = a.textContent) || void 0 === o ? void 0 : o[0]) && (s[0] = {
//                                                     ...s[0],
//                                                     textContent: [{
//                                                         ...s[0].textContent[0],
//                                                         text: e[0]
//                                                     }]
//                                                 });
//                                                 let l = s.length - 1;
//                                                 t.length > 0 && (null === (i = s[l]) || void 0 === i ? void 0 : null === (r = i.textContent) || void 0 === r ? void 0 : r[0]) && (s[l] = {
//                                                     ...s[l],
//                                                     textContent: [{
//                                                         ...s[l].textContent[0],
//                                                         text: t[0]
//                                                     }]
//                                                 }), v(s), e4.ZP.capture("slideshow_generated", {
//                                                     hooks: e,
//                                                     slidesCount: n.length,
//                                                     timestamp: new Date().toISOString()
//                                                 })
//                                             }
//                                         });
//                                     case "Text":
//                                         return (0, c.jsx)(tl, {});
//                                     case "Background":
//                                         return (0, c.jsx)(td, {});
//                                     default:
//                                         return null
//                                 }
//                             })()]
//                         }), (0, c.jsx)("div", {
//                             className: "flex-grow overflow-hidden bg-gray-100 border-l border-gray-300 z-0",
//                             children: ei.length > 0 ? (0, c.jsx)(en, {
//                                 slides: ei,
//                                 currentSlideIndex: b
//                             }) : (0, c.jsx)("p", {
//                                 className: "text-center mt-10",
//                                 children: "No slides to display. Create some slides to see the preview."
//                             })
//                         })]
//                     }), (0, c.jsx)(tg, {
//                         isOpen: ea,
//                         setIsOpen: er,
//                         projectName: B,
//                         setProjectName: q,
//                         folders: J,
//                         selectedFolderId: Q,
//                         setSelectedFolderId: K,
//                         handleSaveGeneration: ec,
//                         isSlideshowEmpty: es
//                     }), (0, c.jsx)(tp, {
//                         isOpen: ee,
//                         setIsOpen: eo,
//                         onExport: () => eo(!1),
//                         projectName: (null == N ? void 0 : N.name) || "slideshow"
//                     })]
//                 })
//             }
//             let tp = e => {
//                     let {
//                         isOpen: t,
//                         setIsOpen: n,
//                         onExport: o,
//                         projectName: a
//                     } = e, [r, i] = (0, h.useState)(["english"]);
//                     return (0, c.jsx)(T.Vq, {
//                         open: t,
//                         onOpenChange: n,
//                         children: (0, c.jsxs)(T.cZ, {
//                             children: [(0, c.jsx)(T.fK, {
//                                 children: (0, c.jsx)(T.$N, {
//                                     className: "text-xl font-semibold",
//                                     children: "Export Slideshow"
//                                 })
//                             }), (0, c.jsx)("p", {
//                                 className: "text-sm text-gray-500 mt-2 mb-4",
//                                 children: "Select the language(s) you would like to export the slideshow to"
//                             }), (0, c.jsx)(S, {
//                                 disabled: !1,
//                                 selectedLanguages: r,
//                                 onLanguagesChange: e => {
//                                     i(e)
//                                 }
//                             }), (0, c.jsxs)("div", {
//                                 className: "flex justify-end space-x-2 mt-6",
//                                 children: [(0, c.jsx)(g.z, {
//                                     variant: "outline",
//                                     onClick: () => n(!1),
//                                     children: "Cancel"
//                                 }), " ", (0, c.jsx)(el, {
//                                     projectName: a,
//                                     selectedLanguages: r
//                                 })]
//                             })]
//                         })
//                     })
//                 },
//                 tg = e => {
//                     let {
//                         isOpen: t,
//                         setIsOpen: n,
//                         projectName: o,
//                         setProjectName: a,
//                         folders: r,
//                         selectedFolderId: i,
//                         setSelectedFolderId: s,
//                         handleSaveGeneration: l,
//                         isSlideshowEmpty: d
//                     } = e;
//                     return (0, c.jsx)(T.Vq, {
//                         open: t,
//                         onOpenChange: n,
//                         children: (0, c.jsxs)(T.cZ, {
//                             children: [(0, c.jsx)(T.fK, {
//                                 children: (0, c.jsx)(T.$N, {
//                                     className: "text-xl font-semibold",
//                                     children: "Save Your Project"
//                                 })
//                             }), (0, c.jsxs)("div", {
//                                 className: "p-4",
//                                 children: [(0, c.jsx)(y.I, {
//                                     type: "text",
//                                     className: "w-full mb-4",
//                                     value: o,
//                                     onChange: e => a(e.target.value),
//                                     placeholder: "Project Name"
//                                 }), (0, c.jsx)("label", {
//                                     className: "block text-sm font-medium text-gray-700 mb-2",
//                                     children: "Select a folder (optional):"
//                                 }), (0, c.jsxs)(w.Ph, {
//                                     value: i || "none",
//                                     onValueChange: e => s("none" === e ? null : e),
//                                     children: [(0, c.jsx)(w.i4, {
//                                         className: "w-full",
//                                         children: (0, c.jsx)(w.ki, {
//                                             placeholder: "Select a folder"
//                                         })
//                                     }), (0, c.jsx)(w.Bw, {
//                                         children: (0, c.jsxs)(w.DI, {
//                                             children: [(0, c.jsx)(w.Ql, {
//                                                 value: "none",
//                                                 children: "No folder"
//                                             }), r.map(e => (0, c.jsx)(w.Ql, {
//                                                 value: e.id,
//                                                 children: e.name
//                                             }, e.id))]
//                                         })
//                                     })]
//                                 }), (0, c.jsxs)("div", {
//                                     className: "flex space-x-2 mt-4",
//                                     children: [(0, c.jsx)(g.z, {
//                                         className: "flex-1",
//                                         onClick: () => l(null),
//                                         disabled: d || !o.trim(),
//                                         children: "Save Without Folder"
//                                     }), (0, c.jsx)(g.z, {
//                                         className: "flex-1",
//                                         onClick: () => l(i),
//                                         disabled: d || !o.trim() || !i,
//                                         variant: i ? "default" : "outline",
//                                         children: "Save to Folder"
//                                     })]
//                                 })]
//                             })]
//                         })
//                     })
//                 }
//         },
//         94693: function(e, t, n) {
//             "use strict";
//             n.d(t, {
//                 C: function() {
//                     return s
//                 }
//             });
//             var o = n(57437);
//             n(2265);
//             var a = n(12218),
//                 r = n(37440);
//             let i = (0, a.j)("inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2", {
//                 variants: {
//                     variant: {
//                         default: "border-transparent bg-primary text-primary-foreground hover:bg-primary/80",
//                         secondary: "border-transparent bg-secondary text-secondary-foreground hover:bg-secondary/80",
//                         destructive: "border-transparent bg-destructive text-destructive-foreground hover:bg-destructive/80",
//                         outline: "text-foreground"
//                     }
//                 },
//                 defaultVariants: {
//                     variant: "default"
//                 }
//             });

//             function s(e) {
//                 let {
//                     className: t,
//                     variant: n,
//                     ...a
//                 } = e;
//                 return (0, o.jsx)("div", {
//                     className: (0, r.cn)(i({
//                         variant: n
//                     }), t),
//                     ...a
//                 })
//             }
//         },
//         50495: function(e, t, n) {
//             "use strict";
//             n.d(t, {
//                 d: function() {
//                     return l
//                 },
//                 z: function() {
//                     return c
//                 }
//             });
//             var o = n(57437),
//                 a = n(2265),
//                 r = n(71538),
//                 i = n(12218),
//                 s = n(37440);
//             let l = (0, i.j)("inline-flex items-center justify-center whitespace-nowrap rounded-lg text-sm font-medium transition-colors disabled:pointer-events-none disabled:opacity-50", {
//                     variants: {
//                         variant: {
//                             default: "bg-primary text-primary-foreground hover:bg-primary/90",
//                             destructive: "bg-destructive text-destructive-foreground hover:bg-destructive/90",
//                             outline: "border border-input bg-background hover:bg-accent hover:text-accent-foreground",
//                             secondary: "bg-secondary text-secondary-foreground hover:bg-secondary/80",
//                             ghost: "hover:bg-accent hover:text-accent-foreground",
//                             link: "text-primary underline-offset-4 hover:underline"
//                         },
//                         size: {
//                             default: "h-10 px-4 py-2",
//                             sm: "h-9 rounded-lg px-3",
//                             lg: "h-11 rounded-lg px-8",
//                             icon: "h-10 w-10"
//                         }
//                     },
//                     defaultVariants: {
//                         variant: "default",
//                         size: "default"
//                     }
//                 }),
//                 c = a.forwardRef((e, t) => {
//                     let {
//                         className: n,
//                         variant: a,
//                         size: i,
//                         asChild: c = !1,
//                         ...d
//                     } = e, h = c ? r.g7 : "button";
//                     return (0, o.jsx)(h, {
//                         className: (0, s.cn)(l({
//                             variant: a,
//                             size: i,
//                             className: n
//                         })),
//                         ref: t,
//                         ...d
//                     })
//                 });
//             c.displayName = "Button"
//         },
//         36013: function(e, t, n) {
//             "use strict";
//             n.d(t, {
//                 Ol: function() {
//                     return s
//                 },
//                 SZ: function() {
//                     return c
//                 },
//                 Zb: function() {
//                     return i
//                 },
//                 aY: function() {
//                     return d
//                 },
//                 eW: function() {
//                     return h
//                 },
//                 ll: function() {
//                     return l
//                 }
//             });
//             var o = n(57437),
//                 a = n(2265),
//                 r = n(37440);
//             let i = a.forwardRef((e, t) => {
//                 let {
//                     className: n,
//                     ...a
//                 } = e;
//                 return (0, o.jsx)("div", {
//                     ref: t,
//                     className: (0, r.cn)("rounded-lg border bg-card text-card-foreground shadow-sm", n),
//                     ...a
//                 })
//             });
//             i.displayName = "Card";
//             let s = a.forwardRef((e, t) => {
//                 let {
//                     className: n,
//                     ...a
//                 } = e;
//                 return (0, o.jsx)("div", {
//                     ref: t,
//                     className: (0, r.cn)("flex flex-col space-y-1.5 p-6", n),
//                     ...a
//                 })
//             });
//             s.displayName = "CardHeader";
//             let l = a.forwardRef((e, t) => {
//                 let {
//                     className: n,
//                     ...a
//                 } = e;
//                 return (0, o.jsx)("h3", {
//                     ref: t,
//                     className: (0, r.cn)("text-2xl font-semibold leading-none tracking-tight", n),
//                     ...a
//                 })
//             });
//             l.displayName = "CardTitle";
//             let c = a.forwardRef((e, t) => {
//                 let {
//                     className: n,
//                     ...a
//                 } = e;
//                 return (0, o.jsx)("p", {
//                     ref: t,
//                     className: (0, r.cn)("text-sm text-muted-foreground", n),
//                     ...a
//                 })
//             });
//             c.displayName = "CardDescription";
//             let d = a.forwardRef((e, t) => {
//                 let {
//                     className: n,
//                     ...a
//                 } = e;
//                 return (0, o.jsx)("div", {
//                     ref: t,
//                     className: (0, r.cn)("p-6 pt-0", n),
//                     ...a
//                 })
//             });
//             d.displayName = "CardContent";
//             let h = a.forwardRef((e, t) => {
//                 let {
//                     className: n,
//                     ...a
//                 } = e;
//                 return (0, o.jsx)("div", {
//                     ref: t,
//                     className: (0, r.cn)("flex items-center p-6 pt-0", n),
//                     ...a
//                 })
//             });
//             h.displayName = "CardFooter"
//         },
//         83102: function(e, t, n) {
//             "use strict";
//             n.d(t, {
//                 I: function() {
//                     return i
//                 }
//             });
//             var o = n(57437),
//                 a = n(2265),
//                 r = n(37440);
//             let i = a.forwardRef((e, t) => {
//                 let {
//                     className: n,
//                     type: a,
//                     ...i
//                 } = e;
//                 return (0, o.jsx)("input", {
//                     type: a,
//                     className: (0, r.cn)("flex h-10 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground disabled:cursor-not-allowed disabled:opacity-50 focus:outline-none", n),
//                     ref: t,
//                     ...i
//                 })
//             });
//             i.displayName = "Input"
//         },
//         67135: function(e, t, n) {
//             "use strict";
//             n.d(t, {
//                 _: function() {
//                     return c
//                 }
//             });
//             var o = n(57437),
//                 a = n(2265),
//                 r = n(38364),
//                 i = n(12218),
//                 s = n(37440);
//             let l = (0, i.j)("text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"),
//                 c = a.forwardRef((e, t) => {
//                     let {
//                         className: n,
//                         ...a
//                     } = e;
//                     return (0, o.jsx)(r.f, {
//                         ref: t,
//                         className: (0, s.cn)(l(), n),
//                         ...a
//                     })
//                 });
//             c.displayName = r.f.displayName
//         },
//         46294: function(e, t, n) {
//             "use strict";
//             n.d(t, {
//                 Bw: function() {
//                     return g
//                 },
//                 DI: function() {
//                     return h
//                 },
//                 Ph: function() {
//                     return d
//                 },
//                 Ql: function() {
//                     return w
//                 },
//                 i4: function() {
//                     return f
//                 },
//                 ki: function() {
//                     return u
//                 },
//                 n5: function() {
//                     return y
//                 }
//             });
//             var o = n(57437),
//                 a = n(2265),
//                 r = n(17549),
//                 i = n(42421),
//                 s = n(14392),
//                 l = n(22468),
//                 c = n(37440);
//             let d = r.fC,
//                 h = r.ZA,
//                 u = r.B4,
//                 f = a.forwardRef((e, t) => {
//                     let {
//                         className: n,
//                         children: a,
//                         ...s
//                     } = e;
//                     return (0, o.jsxs)(r.xz, {
//                         ref: t,
//                         className: (0, c.cn)("flex h-10 w-full items-center justify-between rounded-lg border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus:outline-none disabled:cursor-not-allowed disabled:opacity-50 [&>span]:line-clamp-1", n),
//                         ...s,
//                         children: [a, (0, o.jsx)(r.JO, {
//                             asChild: !0,
//                             children: (0, o.jsx)(i.Z, {
//                                 className: "h-4 w-4 opacity-50"
//                             })
//                         })]
//                     })
//                 });
//             f.displayName = r.xz.displayName;
//             let m = a.forwardRef((e, t) => {
//                 let {
//                     className: n,
//                     ...a
//                 } = e;
//                 return (0, o.jsx)(r.u_, {
//                     ref: t,
//                     className: (0, c.cn)("flex cursor-default items-center justify-center py-1", n),
//                     ...a,
//                     children: (0, o.jsx)(s.Z, {
//                         className: "h-4 w-4"
//                     })
//                 })
//             });
//             m.displayName = r.u_.displayName;
//             let p = a.forwardRef((e, t) => {
//                 let {
//                     className: n,
//                     ...a
//                 } = e;
//                 return (0, o.jsx)(r.$G, {
//                     ref: t,
//                     className: (0, c.cn)("flex cursor-default items-center justify-center py-1", n),
//                     ...a,
//                     children: (0, o.jsx)(i.Z, {
//                         className: "h-4 w-4"
//                     })
//                 })
//             });
//             p.displayName = r.$G.displayName;
//             let g = a.forwardRef((e, t) => {
//                 let {
//                     className: n,
//                     children: a,
//                     position: i = "popper",
//                     ...s
//                 } = e;
//                 return (0, o.jsx)(r.h_, {
//                     children: (0, o.jsxs)(r.VY, {
//                         ref: t,
//                         className: (0, c.cn)("relative z-50 max-h-96 min-w-[8rem] overflow-hidden rounded-lg border bg-popover text-popover-foreground shadow-md data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2", "popper" === i && "data-[side=bottom]:translate-y-1 data-[side=left]:-translate-x-1 data-[side=right]:translate-x-1 data-[side=top]:-translate-y-1", n),
//                         position: i,
//                         ...s,
//                         children: [(0, o.jsx)(m, {}), (0, o.jsx)(r.l_, {
//                             className: (0, c.cn)("p-1", "popper" === i && "h-[var(--radix-select-trigger-height)] w-full min-w-[var(--radix-select-trigger-width)]"),
//                             children: a
//                         }), (0, o.jsx)(p, {})]
//                     })
//                 })
//             });
//             g.displayName = r.VY.displayName;
//             let y = a.forwardRef((e, t) => {
//                 let {
//                     className: n,
//                     ...a
//                 } = e;
//                 return (0, o.jsx)(r.__, {
//                     ref: t,
//                     className: (0, c.cn)("py-1.5 pl-8 pr-2 text-sm font-semibold", n),
//                     ...a
//                 })
//             });
//             y.displayName = r.__.displayName;
//             let w = a.forwardRef((e, t) => {
//                 let {
//                     className: n,
//                     children: a,
//                     ...i
//                 } = e;
//                 return (0, o.jsxs)(r.ck, {
//                     ref: t,
//                     className: (0, c.cn)("relative flex w-full cursor-default select-none items-center rounded-sm py-1.5 pl-8 pr-2 text-sm outline-none focus:bg-accent focus:text-accent-foreground data-[disabled]:pointer-events-none data-[disabled]:opacity-50", n),
//                     ...i,
//                     children: [(0, o.jsx)("span", {
//                         className: "absolute left-2 flex h-3.5 w-3.5 items-center justify-center",
//                         children: (0, o.jsx)(r.wU, {
//                             children: (0, o.jsx)(l.Z, {
//                                 className: "h-4 w-4"
//                             })
//                         })
//                     }), (0, o.jsx)(r.eT, {
//                         children: a
//                     })]
//                 })
//             });
//             w.displayName = r.ck.displayName, a.forwardRef((e, t) => {
//                 let {
//                     className: n,
//                     ...a
//                 } = e;
//                 return (0, o.jsx)(r.Z0, {
//                     ref: t,
//                     className: (0, c.cn)("-mx-1 my-1 h-px bg-muted", n),
//                     ...a
//                 })
//             }).displayName = r.Z0.displayName
//         },
//         74421: function(e, t, n) {
//             "use strict";
//             n.d(t, {
//                 r: function() {
//                     return s
//                 }
//             });
//             var o = n(57437),
//                 a = n(2265),
//                 r = n(9646),
//                 i = n(37440);
//             let s = a.forwardRef((e, t) => {
//                 let {
//                     className: n,
//                     ...a
//                 } = e;
//                 return (0, o.jsx)(r.fC, {
//                     className: (0, i.cn)("peer inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border-2 border-transparent transition-colors disabled:cursor-not-allowed disabled:opacity-50 data-[state=checked]:bg-primary data-[state=unchecked]:bg-input", n),
//                     ...a,
//                     ref: t,
//                     children: (0, o.jsx)(r.bU, {
//                         className: (0, i.cn)("pointer-events-none block h-5 w-5 rounded-full bg-background shadow-lg ring-0 transition-transform data-[state=checked]:translate-x-5 data-[state=unchecked]:translate-x-0")
//                     })
//                 })
//             });
//             s.displayName = r.fC.displayName
//         },
//         93146: function(e, t, n) {
//             "use strict";
//             n.d(t, {
//                 g: function() {
//                     return i
//                 }
//             });
//             var o = n(57437),
//                 a = n(2265),
//                 r = n(37440);
//             let i = a.forwardRef((e, t) => {
//                 let {
//                     className: n,
//                     ...a
//                 } = e;
//                 return (0, o.jsx)("textarea", {
//                     className: (0, r.cn)("flex min-h-[80px] w-full rounded-lg border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50", n),
//                     ref: t,
//                     ...a
//                 })
//             });
//             i.displayName = "Textarea"
//         }
//     },
//     function(e) {
//         e.O(0, [6989, 5570, 4868, 2477, 7557, 9340, 9008, 8726, 7138, 4264, 6648, 6611, 4276, 6710, 6212, 8539, 2971, 7023, 1744], function() {
//             return e(e.s = 86702)
//         }), _N_E = e.O()
//     }
// ]);