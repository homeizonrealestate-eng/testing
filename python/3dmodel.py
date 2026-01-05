import sys
import os
import json
import shutil
from inference_sdk import InferenceHTTPClient
import numpy as np
from shapely.geometry import Polygon
import trimesh
from trimesh.visual import ColorVisuals
 
# -----------------------------
# Configuration
# -----------------------------
WALL_HEIGHT = 90.0
DOOR_HEIGHT = 90.0
WINDOW_HEIGHT = 40.0
FLOOR_THICKNESS = 5.0
 
# Colors
WALL_COLOR = [200, 200, 200, 255]
DOOR_COLOR = [0, 0, 0, 0]
WINDOW_COLOR = [0, 0, 0, 0]
FLOOR_COLOR = [240, 230, 210, 255]
 
ROBOFLOW_API_URL = "https://serverless.roboflow.com"
ROBOFLOW_API_KEY = "EupadMxs4tKX2EVvnx6D"
 
# -----------------------------
# Uploads folder setup
# -----------------------------
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
UPLOADS_DIR = os.path.join(BASE_DIR, "uploads")
os.makedirs(UPLOADS_DIR, exist_ok=True)
 
 
def create_mesh_from_prediction(pred, class_name, height, color):
    if "points" in pred and pred["points"]:
        pts = [(p['x'], p['y']) for p in pred['points']]
        poly = Polygon(pts)
    else:
        x, y, w, h = int(pred['x']), int(pred['y']), int(pred['width']), int(pred['height'])
        x1, y1 = x - w // 2, y - h // 2
        x2, y2 = x + w // 2, y + h // 2
        pts = [(x1, y1), (x2, y1), (x2, y2), (x1, y2)]
        poly = Polygon(pts)
 
    if not poly.is_valid or poly.area == 0:
        return None, None
 
    mesh = trimesh.creation.extrude_polygon(poly, height)
    mesh.visual = ColorVisuals(mesh, face_colors=color)
    return mesh, list(poly.exterior.coords)
 
 
def create_floor_from_walls(wall_meshes, thickness, color):
    if not wall_meshes:
        return None, None
   
    all_vertices = np.vstack([mesh.vertices for mesh in wall_meshes])
    min_bounds = np.min(all_vertices, axis=0)
    max_bounds = np.max(all_vertices, axis=0)
   
    floor_poly = Polygon([
        [min_bounds[0], min_bounds[1]],
        [max_bounds[0], min_bounds[1]],
        [max_bounds[0], max_bounds[1]],
        [min_bounds[0], max_bounds[1]]
    ])
   
    floor_mesh = trimesh.creation.extrude_polygon(floor_poly, thickness)
    floor_mesh.visual = ColorVisuals(floor_mesh, face_colors=color)
    floor_mesh.apply_translation([0, 0, -thickness])
   
    return floor_mesh, list(floor_poly.exterior.coords)
 
 
def process_image(image_path):
    CLIENT = InferenceHTTPClient(
        api_url=ROBOFLOW_API_URL,
        api_key=ROBOFLOW_API_KEY
    )
 
    result_walls = CLIENT.infer(image_path, model_id="floor-plan-walls-xokpm/1")
    result_doors_windows = CLIENT.infer(image_path, model_id="floor-plan-all-objects/4")
 
    all_predictions = result_walls['predictions'] + result_doors_windows['predictions']
 
    wall_meshes = []
    opening_meshes = []
    json_output = {"walls": [], "doors": [], "windows": [], "floor": None}
 
    for idx, pred in enumerate(all_predictions):
        class_name = pred['class'].lower().strip()
        if class_name in ["single door", "double door", "door"]:
            class_name = "door"
            height = DOOR_HEIGHT
            color = DOOR_COLOR
        elif class_name in ["window", "windows"]:
            class_name = "window"
            height = WINDOW_HEIGHT
            color = WINDOW_COLOR
        elif class_name == "wall":
            height = WALL_HEIGHT
            color = WALL_COLOR
        else:
            continue  
 
        mesh, coords = create_mesh_from_prediction(pred, class_name, height, color)
        if not mesh:
            continue
 
        obj_data = {
            "id": idx,
            "type": class_name,
            "height": height,
            "coordinates": coords
        }
 
        if class_name == "wall":
            mesh.name = f"Wall_{idx}"
            wall_meshes.append(mesh)
            json_output["walls"].append(obj_data)
        elif class_name == "door":
            mesh.name = f"Door_{idx}"
            opening_meshes.append(mesh)
            json_output["doors"].append(obj_data)
        elif class_name == "window":
            mesh.name = f"Window_{idx}"
            opening_meshes.append(mesh)
            json_output["windows"].append(obj_data)
 
    floor_mesh, floor_coords = create_floor_from_walls(wall_meshes, FLOOR_THICKNESS, FLOOR_COLOR)
    if floor_mesh:
        json_output["floor"] = {
            "thickness": FLOOR_THICKNESS,
            "coordinates": floor_coords
        }
 
    walls = trimesh.util.concatenate(wall_meshes) if wall_meshes else None
    openings = trimesh.util.concatenate(opening_meshes) if opening_meshes else None
 
    if walls and openings:
        try:
            walls_with_openings = walls.difference(openings, engine='blender')
        except:
            walls_with_openings = walls
    elif walls:
        walls_with_openings = walls
    else:
        walls_with_openings = None
 
    scene_elements = []
    if walls_with_openings:
        scene_elements.append(walls_with_openings)
    if floor_mesh:
        scene_elements.append(floor_mesh)
 
    if scene_elements:
        scene = trimesh.Scene()
        for element in scene_elements:
            scene.add_geometry(element)
        scene.apply_translation(-scene.centroid)
 
        # -----------------------------
        # Save outputs to uploads folder

        # -----------------------------
        BASE_URL = "http://157.66.191.24:3028/python/uploads"

        # Inside process_image(), after saving the files:
output_glb = os.path.join(UPLOADS_DIR, "floorplan_with_holes.glb")
output_json = os.path.join(UPLOADS_DIR, "floorplan_data.json")
output_obj = os.path.join(UPLOADS_DIR, "floorplan_with_holes.obj")

scene.export(output_glb)
scene.export(output_obj)
with open(output_json, "w") as f:
    json.dump(json_output, f, indent=4)

# Return HTTP URLs instead of local paths
return {
    "status": "success",
    "glb": f"{BASE_URL}/floorplan_with_holes.glb",
    "json": f"{BASE_URL}/floorplan_data.json",
    "obj": f"{BASE_URL}/floorplan_with_holes.obj"
}
    else:
        return {"status": "error", "message": "No valid geometry created"}
 
 
if __name__ == "__main__":
    image_path = sys.argv[1]   # Node.js se image path milega
    result = process_image(image_path)
    print(json.dumps(result))