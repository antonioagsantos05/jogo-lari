const tracks={3:[0,0,7,5,3,7,10,7,5,5,8,10,7,3,2,0],4:[0,7,4,7,9,7,4,2,5,9,12,9,7,4,2,0],5:[0,3,7,10,12,10,7,3,5,8,12,8,7,3,2,0],6:[0,1,7,3,0,3,6,1,5,1,8,6,3,1,0,0],2:[0,0,3,7,6,3,0,7,1,1,5,8,7,5,3,1],7:[0,4,7,12,11,9,7,4,5,9,12,14,12,9,7,0]};

const storyTracks = {
  opening: {
    root: 293.66, beat: .46, duration: 1.12, voice: 'sine', bass: [0, -5, -3, -7, 0, -3, -5, 0],
    bassEvery: 3, volume: .065, harmony: [7, 12],
    melody: [0, 7, 12, 14, 11, null, 9, 5, 2, 0, null, null,
      4, 7, 9, 12, 16, null, 14, 11, 7, 4, 2, null]
  },
  capture: {
    root: 146.83, beat: .32, duration: .49, voice: 'sine', bass: [0, 0, 6, 1],
    bassEvery: 4, volume: .052,
    melody: [0, null, 3, 0, 6, null, 3, 1, 0, 0, 10, 6, 5, 3, 1, null]
  },
  current: {
    root: 329.63, beat: .26, duration: .39, voice: 'sine', bass: [0, 9, 5, 7],
    bassEvery: 4, volume: .075, melody: [0, 4, 7, 11, 9, 7, 4, null, 5, 7, 9, 12, 11, 7, 4, 2]
  },
  garden: {
    root: 246.94, beat: .34, duration: .42, voice: 'triangle', bass: [0, 5, 3, 7],
    bassEvery: 4, volume: .07, melody: [7, null, 3, 0, 5, 7, 10, null, 12, 10, 7, 5, 3, 0, 2, null]
  },
  marsh: {
    root: 311.13, beat: .38, duration: .62, voice: 'sine', bass: [0, -3, -5, 2],
    melody: [0, 7, 10, null, 5, 7, 3, 0, 2, 5, 8, 12, 10, 7, 5, null]
  },
  aqueduct: {
    root: 185, beat: .35, duration: .56, voice: 'sine', bass: [0, -2, 3, -5],
    melody: [0, null, 7, 3, 2, null, 5, 2, 3, 7, 10, null, 8, 5, 2, null]
  },
  orchard: {
    root: 349.23, beat: .42, duration: .72, voice: 'sine', bass: [0, -3, -5, -7],
    bassEvery: 3, harmony: [7, 12],
    melody: [4, 7, 9, 7, 4, null, 2, 5, 7, 5, 0, null]
  },
  echoes: {
    root: 174.61, beat: .23, duration: .31, voice: 'triangle', bass: [0, 3, 6, 5],
    bassEvery: 4, volume: .075, melody: [0, 7, 8, 7, 3, 5, 3, 0, 0, 5, 6, 5, 10, 8, 5, 3]
  }
};
