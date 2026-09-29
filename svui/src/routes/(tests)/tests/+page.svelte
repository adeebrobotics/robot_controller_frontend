<script lang="ts">
    import { Badge } from "$lib/components/ui/badge";
</script>

<div class="min-h-screen bg-background p-6">
    <div class="max-w-4xl mx-auto">
        <!-- Header -->
        <div class="mb-8">
            <h1 class="text-4xl font-bold text-foreground mb-4">Test Pages</h1>
            <p class="text-lg text-muted-foreground">
                Collection of test pages for various components and features
            </p>
        </div>

        <!-- Test Categories -->
        <div class="space-y-6">
            <!-- Viz3D Tests -->
            <div class="bg-card border rounded-lg p-6">
                <div class="flex items-center gap-3 mb-4">
                    <div class="w-10 h-10 bg-primary/10 rounded-lg flex items-center justify-center">
                        <svg class="w-5 h-5 text-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10"></path>
                        </svg>
                    </div>
                    <div>
                        <h2 class="text-xl font-semibold">3D Visualization Tests</h2>
                        <p class="text-muted-foreground">Test pages for the 3D visualization components</p>
                    </div>
                </div>

                <div class="grid gap-4">
                    <a 
                        href="/tests/viz3d/static_model" 
                        class="block p-4 border rounded-lg hover:bg-muted/50 transition-colors group"
                    >
                        <div class="flex items-center justify-between">
                            <div>
                                <h3 class="font-medium group-hover:text-primary transition-colors">
                                    Static Model Test
                                </h3>
                                <p class="text-sm text-muted-foreground mt-1">
                                    Test the viz3d canvas with static Adeeb-D1000Z robot model and grid
                                </p>
                                <div class="flex gap-2 mt-2">
                                    <Badge variant="secondary" class="text-xs">Adeeb-D1000Z</Badge>
                                    <Badge variant="secondary" class="text-xs">Static</Badge>
                                    <Badge variant="secondary" class="text-xs">Grid</Badge>
                                </div>
                            </div>
                            <svg class="w-5 h-5 text-muted-foreground group-hover:text-primary transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7"></path>
                            </svg>
                        </div>
                    </a>
                </div>
            </div>

            <!-- World Jog Axis Tests -->
            <div class="bg-card border rounded-lg p-6">
                <div class="flex items-center gap-3 mb-4">
                    <div class="w-10 h-10 bg-primary/10 rounded-lg flex items-center justify-center">
                        <svg class="w-5 h-5 text-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4"></path>
                        </svg>
                    </div>
                    <div>
                        <h2 class="text-xl font-semibold">World Jog Axis Tests</h2>
                        <p class="text-muted-foreground">Test pages for 2D/3D projected world jog axes (Linear & Rotational)</p>
                    </div>
                </div>

                <div class="grid gap-4">
                    <a 
                        href="/tests/jog-axes" 
                        class="block p-4 border rounded-lg hover:bg-muted/50 transition-colors group"
                    >
                        <div class="flex items-center justify-between">
                            <div>
                                <h3 class="font-medium group-hover:text-primary transition-colors">
                                    World Jog Axis Visualizer & Tuner
                                </h3>
                                <p class="text-sm text-muted-foreground mt-1">
                                    Interactive canvas testing XYZ linear axes and RX, RY, RZ tilted arcs with presets for Delta and SerialDH
                                </p>
                                <div class="flex gap-2 mt-2">
                                    <Badge variant="secondary" class="text-xs">SerialDH (6-DOF)</Badge>
                                    <Badge variant="secondary" class="text-xs">Delta (4-DOF)</Badge>
                                    <Badge variant="secondary" class="text-xs">Tilted Arcs</Badge>
                                    <Badge variant="secondary" class="text-xs">Click Events</Badge>
                                </div>
                            </div>
                            <svg class="w-5 h-5 text-muted-foreground group-hover:text-primary transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7"></path>
                            </svg>
                        </div>
                    </a>
                </div>
            </div>
            <div class="bg-card border rounded-lg p-6 opacity-50">
                <div class="flex items-center gap-3 mb-4">
                    <div class="w-10 h-10 bg-muted rounded-lg flex items-center justify-center">
                        <svg class="w-5 h-5 text-muted-foreground" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 6v6m0 0v6m0-6h6m-6 0H6"></path>
                        </svg>
                    </div>
                    <div>
                        <h2 class="text-xl font-semibold text-muted-foreground">More Tests Coming Soon</h2>
                        <p class="text-muted-foreground">Additional test pages will be added here</p>
                    </div>
                </div>
            </div>
        </div>

        <!-- Navigation -->
        <div class="mt-8 flex justify-between items-center">
            <a 
                href="/" 
                class="text-primary hover:text-primary/80 transition-colors"
            >
                ← Back to Home
            </a>
            
            <div class="text-sm text-muted-foreground">
                Test Suite v1.0
            </div>
        </div>
    </div>
</div>
