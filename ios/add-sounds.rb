# بيضيف أصوات الإشعارات لمشروع Xcode (Copy Bundle Resources)
require "xcodeproj"
proj_path = ARGV[0]
names = File.readlines(File.join(__dir__, "sounds.txt")).map(&:strip).reject(&:empty?)
proj = Xcodeproj::Project.open(proj_path)
target = proj.targets.find { |t| t.name == "App" } || proj.targets.first
group = proj.main_group.find_subpath("App", true)
names.each do |n|
  next if group.files.any? { |f| f.path == n }
  ref = group.new_file(n)
  target.resources_build_phase.add_file_reference(ref, true)
end
proj.save
puts "sounds added: #{names.join(', ')}"
